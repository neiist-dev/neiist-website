import { getActivityByIdNoCache, getUserEventTicket } from "@/lib/db/repositories/event.repository";
import { getProductNoCache, validateDiscountCode } from "@/lib/db/repositories/shop.repository";
import { getUser } from "@/lib/db/repositories/user.repository";
import { checkRoles, UserRole } from "@/types/roles";
import type { Activity, SignupFormResponses } from "@/types/events";
import type { StockRequestItem } from "@/types/redis";
import type { OrderSource } from "@/types/shop/order";
import type { Product, ProductChannel, ValidateProductRulesOptions } from "@/types/shop/product";
import type { User } from "@/types/user";
import { validateFormResponses } from "@/utils/calendarUtils";
import { addMoney, lineTotalMoney, subtractMoney } from "@/utils/shop/moneyUtils";
import { isProductDeadlinePassed, isProductUpcoming } from "@/utils/shop/shopUtils";

/**
 * Validates channel, stock-type, and product-type mixing/ticket rules across all shop channels.
 */
export function validateProductRules(
  products: Product[],
  items: Array<{ quantity?: number }>,
  orderSource: OrderSource,
  options: ValidateProductRulesOptions = {}
): string | null {
  const { orderUserIstid = null, enforceChannel = true, enforceTicketRules = true } = options;
  const isFastPos = orderSource === "fast-pos";

  if (enforceChannel) {
    const disallowed = products.find((p) => !p.channels?.includes(orderSource));
    if (disallowed)
      return `O produto "${disallowed.name}" não está disponível para encomenda no canal ${orderSource}.`;
  }

  if (isFastPos && products.some((p) => p.stock_type !== "untracked"))
    return "Apenas produtos com stock untracked podem ser vendidos no balcão rápido";

  const hasTickets = products.some((p) => p.product_type === "event_ticket");
  const hasMerchandise = products.some((p) => p.product_type === "merchandise");
  const hasFoodDrink = products.some((p) => p.product_type === "food_drink");

  if (hasFoodDrink && !isFastPos) return "Produtos alimentares apenas disponíveis no balcão rápido";

  if (hasTickets && (hasMerchandise || hasFoodDrink))
    return "Bilhetes de eventos não podem ser encomendados juntamente com outros produtos";

  if (enforceTicketRules && hasTickets) {
    if (!orderUserIstid) return "A compra de bilhetes requer a identificação do estudante (IST ID)";

    const totalTickets = items.reduce((sum, it) => sum + (it.quantity ?? 1), 0);
    if (totalTickets > 1) return "Apenas é permitido 1 bilhete por utilizador";
  }

  return null;
}

/**
 * Validates cart items, product rules, and discount codes on the server and returns authoritative pricing.
 */
export async function validateAndPriceCartItems(
  itemsInput: StockRequestItem[],
  options: {
    channel?: ProductChannel;
    userIstid?: string | null;
    discountCode?: string | null;
    enforceChannel?: boolean;
    enforceTicketRules?: boolean;
  } = {}
): Promise<
  | { isValid: true; finalAmount: number; productsMap: Map<number, Product> }
  | { isValid: false; error: string }
> {
  const {
    channel = "web",
    userIstid = null,
    discountCode = null,
    enforceChannel = true,
    enforceTicketRules = true,
  } = options;

  if (!itemsInput || itemsInput.length === 0)
    return { isValid: false, error: "O carrinho está vazio." };

  const productIds = Array.from(new Set(itemsInput.map((it) => it.product_id)));
  const fetchedProducts = await Promise.all(productIds.map((id) => getProductNoCache(id)));

  if (fetchedProducts.some((p) => p == null))
    return { isValid: false, error: "Produto inválido no pedido." };

  const products = fetchedProducts as Product[];
  const productsMap = new Map<number, Product>(products.map((p) => [p.id, p]));

  for (const it of itemsInput) {
    const qty = it.quantity ?? 1;
    if (!Number.isInteger(qty) || qty <= 0)
      return { isValid: false, error: "Quantidade inválida no pedido." };

    const prod = productsMap.get(it.product_id)!;
    if (!prod.active || isProductUpcoming(prod) || isProductDeadlinePassed(prod))
      return { isValid: false, error: `O produto "${prod.name}" não está disponível.` };

    if ((prod.variants?.length ?? 0) > 0) {
      const variant = prod.variants?.find((v) => v.id === it.variant_id);
      if (!variant?.active) return { isValid: false, error: "Variante inválida ou inativa." };
    } else if (it.variant_id != null) {
      return { isValid: false, error: "Variante inválida para este produto." };
    }
  }

  const ruleError = validateProductRules(products, itemsInput, channel, {
    orderUserIstid: userIstid,
    enforceChannel,
    enforceTicketRules,
  });
  if (ruleError) return { isValid: false, error: ruleError };

  let calculatedTotal = 0;
  for (const it of itemsInput) {
    const prod = productsMap.get(it.product_id)!;
    const variant = it.variant_id
      ? (prod.variants?.find((v) => v.id === it.variant_id) ?? null)
      : null;
    const lineTotal = lineTotalMoney(prod.price, variant?.price_modifier ?? 0, it.quantity ?? 1);
    calculatedTotal = addMoney(calculatedTotal, lineTotal);
  }

  let discountAmount = 0;
  const cleanCode = typeof discountCode === "string" ? discountCode.trim() : "";
  if (cleanCode) {
    const validation = await validateDiscountCode(
      cleanCode,
      userIstid,
      itemsInput.map((it) => ({
        product_id: it.product_id,
        variant_id: it.variant_id ?? null,
        quantity: it.quantity ?? 1,
      }))
    );

    if (!validation?.is_valid)
      return {
        isValid: false,
        error: validation?.error || "Invalid discount code.",
      };

    discountAmount = Math.min(calculatedTotal, Number(validation.discount_amount) || 0);
  }

  return {
    isValid: true,
    finalAmount: Math.max(0, subtractMoney(calculatedTotal, discountAmount)),
    productsMap,
  };
}

export async function validateActivityTicketOrder(
  items: StockRequestItem[],
  productsMap: Map<number, Product>,
  buyerUser: User | null,
  sessionUserIstid: string | null,
  stockOverride: boolean,
  rawFormResponses: unknown
): Promise<
  | { ok: true; formResponses: SignupFormResponses | undefined }
  | { ok: false; error: string; statusCode: number }
> {
  let formResponses: SignupFormResponses | undefined;

  for (const item of items) {
    const product = productsMap.get(Number(item.product_id));
    if (!product?.event_id) continue;

    const activity = await getActivityByIdNoCache(product.event_id);
    if (!activity) return { ok: false, error: "Evento associado não encontrado.", statusCode: 404 };

    if (!stockOverride) {
      if (!activity.public) {
        const effectiveBuyer =
          buyerUser ?? (sessionUserIstid ? await getUser(sessionUserIstid) : null);
        if (!effectiveBuyer || !checkRoles(effectiveBuyer, [UserRole._MEMBER])) {
          return {
            ok: false,
            error: "Apenas membros do NEIIST podem inscrever-se nesta atividade.",
            statusCode: 403,
          };
        }
      }
      if (!activity.signupEnabled)
        return {
          ok: false,
          error: "As inscrições para esta atividade estão encerradas.",
          statusCode: 403,
        };
      if (activity.signupDeadline && new Date() > new Date(activity.signupDeadline))
        return {
          ok: false,
          error: "O prazo de inscrição para esta atividade já terminou.",
          statusCode: 403,
        };
      if (activity.end && new Date() > new Date(activity.end))
        return { ok: false, error: "Esta atividade já terminou.", statusCode: 403 };
    }

    const existingTicket = sessionUserIstid
      ? await getUserEventTicket(product.event_id, sessionUserIstid)
      : null;
    if (existingTicket?.order_number)
      return {
        ok: false,
        error: "Já tens um bilhete registado para este evento.",
        statusCode: 409,
      };

    if (
      !stockOverride &&
      activity.maxAttendees != null &&
      activity.subscriberCount >= activity.maxAttendees
    ) {
      return {
        ok: false,
        error: "O evento atingiu a capacidade máxima de participantes.",
        statusCode: 409,
      };
    }

    const validation = validateFormResponses(activity.signupFields, rawFormResponses);
    if (!validation.valid) return { ok: false, error: validation.error, statusCode: 400 };
    if (validation.sanitized) formResponses = validation.sanitized;
  }

  return { ok: true, formResponses };
}

export function deriveTicketStockFromActivity(
  activity: Pick<Activity, "maxAttendees" | "subscriberCount" | "signupDeadline">
): {
  stock_type: "limited" | "untracked";
  stock_quantity: number | null;
  order_deadline: string | null;
} {
  const hasCap = activity.maxAttendees != null;
  return {
    stock_type: hasCap ? "limited" : "untracked",
    stock_quantity: hasCap
      ? Math.max(0, activity.maxAttendees! - (activity.subscriberCount ?? 0))
      : null,
    order_deadline: activity.signupDeadline
      ? new Date(activity.signupDeadline).toISOString()
      : null,
  };
}
