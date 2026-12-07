import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { hasPermission } from "@/lib/security/permissions";
import { isPaymentMethod, isPaymentMethodAllowedForChannel } from "@/types/shop/payment";
import { generateOrderNumber } from "@/lib/db/repositories/shop.repository";
import {
  CHECKOUT_HOLD_TTL_SECONDS,
  CheckoutSessionData,
  POS_HOLD_TTL_SECONDS,
  StockRequestItem,
} from "@/types/redis";
import { reserveStockHolds, toStockRequests } from "@/lib/redis/holds";
import {
  buildCheckoutSession,
  canAccessCheckoutSession,
  CURRENT_TERMS_VERSION,
} from "@/lib/shop/checkout";
import {
  discardCheckoutSession,
  getCheckoutSession,
  getRemainingSessionSeconds,
  saveCheckoutSession,
} from "@/lib/redis/sessions";
import { handleApiError } from "@/utils/apiErrorUtils";
import { validateAndPriceCartItems } from "@/lib/shop/pricing";
import { getActivityByIdNoCache, getUserEventTicket } from "@/lib/db/repositories/event.repository";
import { defaultLocale, isValidLocale } from "@/i18n/i18n-config";

const getItemsSignature = (items: StockRequestItem[]) =>
  items
    .map((it) => `${it.product_id}:${it.variant_id ?? 0}:${it.quantity ?? 1}`)
    .sort()
    .join("|");

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser();
    const user = auth?.user;
    if (!user) return NextResponse.json({ error: "Tens de ter sessão iniciada." }, { status: 401 });

    const body = await req.json();
    if (!Array.isArray(body.items) || body.items.length === 0)
      return NextResponse.json({ error: "O carrinho está vazio." }, { status: 400 });

    const channel = body.order_source === "pos" ? "pos" : "web";
    if (channel === "pos" && !hasPermission(user, "pos:access"))
      return NextResponse.json(
        { error: "Sem permissão de acesso ao terminal POS" },
        { status: 403 }
      );

    const targetUserIstid =
      typeof body.user_istid === "string" && body.user_istid.trim() ? body.user_istid.trim() : null;
    if (channel === "pos" && !targetUserIstid && !hasPermission(user, "pos:guest_checkout"))
      return NextResponse.json(
        {
          error:
            "Apenas operadores com permissão pos:guest_checkout podem efetuar vendas a clientes externos",
        },
        { status: 403 }
      );

    const itemsInput: StockRequestItem[] = body.items;
    const paymentMethod = body.payment_method ?? undefined;
    if (
      paymentMethod !== undefined &&
      (!isPaymentMethod(paymentMethod) || !isPaymentMethodAllowedForChannel(channel, paymentMethod))
    ) {
      return NextResponse.json({ error: "Método de pagamento inválido." }, { status: 400 });
    }

    const sessionUserIstid = channel === "pos" ? targetUserIstid : user.istid || null;
    const stockOverride =
      channel === "pos" && hasPermission(user, "orders:override") && body.stock_override === true;
    const defaultTtl = channel === "pos" ? POS_HOLD_TTL_SECONDS : CHECKOUT_HOLD_TTL_SECONDS;
    const requestedOrderNumber =
      typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";

    let existing: CheckoutSessionData | null = null;
    let remainingSeconds = 0;

    if (requestedOrderNumber) {
      const found = await getCheckoutSession(requestedOrderNumber);
      if (found) {
        if (!canAccessCheckoutSession(found, user))
          return NextResponse.json(
            { error: "Sem permissão para esta encomenda." },
            { status: 403 }
          );

        const left = getRemainingSessionSeconds(found);
        const sameItems = getItemsSignature(found.items) === getItemsSignature(itemsInput);
        if (found.order_source === channel && left > 0 && sameItems) {
          existing = found;
          remainingSeconds = left;
        } else {
          await discardCheckoutSession(requestedOrderNumber);
        }
      }

      if (!existing && body.requireExisting === true)
        return NextResponse.json(
          { error: "A sessão de checkout expirou. Volta ao carrinho." },
          { status: 410 }
        );
    }

    const discountCode =
      body.discount_code !== undefined
        ? typeof body.discount_code === "string"
          ? body.discount_code.trim()
          : ""
        : (existing?.discount_code ?? "");

    const pricing = await validateAndPriceCartItems(itemsInput, {
      channel,
      enforceChannel: true,
      enforceTicketRules: true,
      discountCode,
      userIstid: sessionUserIstid,
    });
    if (!pricing.isValid) return NextResponse.json({ error: pricing.error }, { status: 400 });

    for (const item of itemsInput) {
      const product = pricing.productsMap.get(Number(item.product_id));
      if (!product?.event_id) continue;

      const activity = await getActivityByIdNoCache(product.event_id);
      if (!activity)
        return NextResponse.json({ error: "Evento associado não encontrado." }, { status: 404 });

      const existingTicket = sessionUserIstid
        ? await getUserEventTicket(product.event_id, sessionUserIstid)
        : null;
      if (existingTicket?.order_number)
        return NextResponse.json(
          { error: "Já tens um bilhete registado para este evento." },
          { status: 409 }
        );

      if (
        !existingTicket &&
        !stockOverride &&
        activity.maxAttendees !== null &&
        activity.maxAttendees !== undefined &&
        activity.subscriberCount >= activity.maxAttendees
      ) {
        return NextResponse.json(
          { error: "O evento atingiu a capacidade máxima de participantes." },
          { status: 409 }
        );
      }
    }

    const finalTotal = pricing.finalAmount;
    const now = Date.now();
    const orderNumber = existing ? existing.order_number : await generateOrderNumber();
    const expiresAt = existing
      ? existing.expires_at
      : new Date(now + defaultTtl * 1000).toISOString();
    const ttl = existing ? remainingSeconds : defaultTtl;

    if (!existing) {
      const { reqs, pgStocks } = toStockRequests(itemsInput, pricing.productsMap);
      if (
        reqs.length > 0 &&
        !(await reserveStockHolds(orderNumber, reqs, pgStocks, ttl)) &&
        !stockOverride
      ) {
        return NextResponse.json(
          { error: "Stock insuficiente para um ou mais artigos selecionados." },
          { status: 409 }
        );
      }
    }

    const pick = (field: string, fallback: string | null | undefined) =>
      body[field] !== undefined ? body[field] || null : (fallback ?? null);

    const locale = isValidLocale(body.locale) ? body.locale : (existing?.locale ?? defaultLocale);

    let termsAcceptedAt: string | null = existing?.terms_accepted_at ?? null;
    let termsVersion: string | null = existing?.terms_version ?? null;
    if (body.terms_accepted === true) {
      termsAcceptedAt = existing?.terms_accepted_at ?? new Date().toISOString();
      termsVersion = CURRENT_TERMS_VERSION;
    } else if (body.terms_accepted === false) {
      termsAcceptedAt = null;
      termsVersion = null;
    }

    const sessionData = buildCheckoutSession({
      orderNumber,
      channel,
      totalAmount: finalTotal,
      items: existing?.items ?? itemsInput,
      paymentMethod: paymentMethod ?? existing?.payment_method ?? null,
      userIstid: sessionUserIstid,
      customerName:
        channel === "pos"
          ? body.customer_name ||
            existing?.customer_name ||
            (sessionUserIstid ? null : "Cliente POS")
          : body.customer_name || existing?.customer_name || user.name || null,
      customerEmail:
        channel === "pos"
          ? pick("customer_email", existing?.customer_email)
          : body.customer_email || existing?.customer_email || user.email || null,
      customerPhone: pick("customer_phone", existing?.customer_phone),
      customerNif: pick("customer_nif", existing?.customer_nif),
      campus: pick("campus", existing?.campus),
      notes: pick("notes", existing?.notes),
      discountCode: discountCode || null,
      reference: existing?.reference,
      attempt: existing?.attempt,
      shiftId: channel === "pos" ? pick("shift_id", existing?.shift_id) : undefined,
      stockOverride,
      createdBy: channel === "pos" ? user.istid : undefined,
      termsAcceptedAt,
      termsVersion,
      locale,
      ttlSeconds: ttl,
      createdAt: existing?.created_at,
      expiresAt,
    });

    await saveCheckoutSession(sessionData, ttl);

    return NextResponse.json({
      orderNumber,
      totalAmount: finalTotal,
      expiresAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
