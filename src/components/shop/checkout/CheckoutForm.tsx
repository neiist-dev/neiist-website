"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiClock } from "react-icons/fi";
import PaymentOverlay from "@/components/shop/PaymentOverlay";
import CheckoutPaymentModal from "@/components/shop/checkout/CheckoutPaymentModal";
import ActivitySignupFields, {
  useActivitySignupFields,
} from "@/components/activities/ActivitySignupFields";
import { validateFormResponses } from "@/utils/calendarUtils";
import {
  Accordion,
  Alert,
  Button,
  Checkbox,
  Divider,
  EmptyState,
  Field,
  Heading,
  Input,
  Radio,
  RadioGroup,
  Stack,
  Text,
  Textarea,
} from "@neiist/ui";
import { useCheckoutHold } from "@/hooks/shop/checkout/useCheckoutHold";
import {
  getCartItemVariant,
  getCartItemUnitPrice,
  calculateCartSubtotal,
  clearClientCart,
  getItemImage,
  getLocalizedPaymentMethods,
  formatTimer,
} from "@/utils/shop/shopUtils";
import styles from "@/styles/components/shop/checkout/CheckoutForm.module.css";

import { Campus } from "@/types/shop/order";
import {
  CheckoutChoice,
  PaymentMethod,
  RESERVATION,
  ONLINE_PAYMENT_METHODS,
} from "@/types/shop/payment";
import { CartItem, ProductType } from "@/types/shop/product";
import Image from "next/image";
import { User } from "@/types/user";
import type {
  ApplePayPaymentRequest,
  ApplePayPaymentToken,
  CreateCheckoutResponse,
  VerifyCheckoutResponse,
} from "@/types/shop/sumup";
import VariantTags from "@/components/shop/VariantTags";
import { validateDiscount } from "@/utils/shop/discountUtils";
import { subtractMoney, toCents, fromCents, formatMoney } from "@/utils/shop/moneyUtils";
import type { Dictionary } from "@/i18n/dictionaries";

interface CheckoutFormProps {
  user: User;
  locale?: string;
  dict: Dictionary["checkout_form"];
  pendingPaymentDict: Dictionary["pending_payment"];
  checkoutOverlayDict: Dictionary["checkout_overlay"];
  paymentsDict: Dictionary["payments"];
  basePath?: string;
}

export default function CheckoutForm({
  user,
  locale,
  dict,
  pendingPaymentDict,
  checkoutOverlayDict,
  paymentsDict,
  basePath,
}: CheckoutFormProps) {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [campus, setCampus] = useState<Campus>(Campus._Alameda);
  const [payment, setPayment] = useState<CheckoutChoice | null>(null);
  const [applePayAvailable, setApplePayAvailable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [submittedPaymentMethod, setSubmittedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [isCheckoutCompleted, setIsCheckoutCompleted] = useState(false);
  const [discountCode, setDiscountCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    discount_amount: number;
  } | null>(null);
  const [discountLoading, setDiscountLoading] = useState(false);

  const [phone, setPhone] = useState(user.phone || "");
  const [nif, setNif] = useState("");
  const [notes, setNotes] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  useEffect(() => {
    const load = () => {
      try {
        const raw = localStorage.getItem("cart") || "[]";
        setCart(JSON.parse(raw));
      } catch {
        setCart([]);
      } finally {
        setCartLoaded(true);
      }
    };
    load();
    window.addEventListener("cartUpdated", load);
    return () => window.removeEventListener("cartUpdated", load);
  }, []);

  const [applePayResult, setApplePayResult] = useState<
    { status: "success"; orderNumber: string } | { status: "error"; message: string } | null
  >(null);

  const { hold, apiItems, remainingSeconds, isAcquiring, syncSession, clearHold } = useCheckoutHold(
    {
      cart,
      cartLoaded,
      isCompleted: isCheckoutCompleted,
      pauseExpiry: orderNumber !== null || applePayResult !== null || loading,
      expiredMessage: dict.hold_expired,
      reserveErrorMessage: dict.error_checkout_create,
      basePath,
    }
  );

  const handleHoldEnded = useCallback(() => {
    setIsCheckoutCompleted(true);
    clearHold();
  }, [clearHold]);

  const handleCancelOverlay = useCallback(() => {
    setSubmittedPaymentMethod(null);
    setOrderNumber(null);
  }, []);

  useEffect(() => {
    setAppliedDiscount(null);
  }, [cart]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.isSecureContext) return;
    try {
      setApplePayAvailable(Boolean(window.ApplePaySession?.canMakePayments()));
    } catch {
      setApplePayAvailable(false);
    }
  }, []);

  const cartTotal = calculateCartSubtotal(cart);
  const discountAmount = appliedDiscount?.discount_amount ?? 0;
  const total = Math.max(subtractMoney(cartTotal, discountAmount), 0);
  const isFreeOrder = total === 0;
  const subtotal = fromCents(Math.round(toCents(cartTotal) / 1.23)); // Price without IVA
  const taxes = subtractMoney(cartTotal, subtotal); // IVA amount (23% of subtotal)
  const hasTickets = cart.some((item) => item.product.product_type === ProductType._EVENT_TICKET);
  const hasMerchandise = cart.some(
    (item) => item.product.product_type !== ProductType._EVENT_TICKET
  );
  const isMixedInvalid = hasTickets && hasMerchandise;
  const postCheckoutSection = hasTickets ? "my-tickets" : "my-orders";
  const postCheckoutLabel = hasTickets
    ? checkoutOverlayDict.view_my_tickets
    : checkoutOverlayDict.view_my_orders;
  let ticketEventId: string | null = null;
  for (const item of cart) {
    if (item.product.product_type === ProductType._EVENT_TICKET) {
      ticketEventId = item.product.event_id ?? null;
      break;
    }
  }

  const { signupFields, formResponses, setFormResponse } = useActivitySignupFields(ticketEventId);

  const buildReserveFields = (paymentMethod?: PaymentMethod) => ({
    payment_method: paymentMethod,
    customer_name: user.name,
    customer_email: user.email,
    customer_phone: phone.trim() || user.phone || undefined,
    customer_nif: nif || undefined,
    campus,
    notes: notes || undefined,
    discount_code: appliedDiscount?.code ?? undefined,
    form_responses: signupFields.length > 0 ? formResponses : undefined,
    terms_accepted: termsAccepted,
    locale: locale === "en" ? "en" : "pt",
  });

  const handleApplyDiscount = async () => {
    const code = discountCode.trim();
    if (!code) {
      setAppliedDiscount(null);
      Alert.error(paymentsDict.discount_enter);
      return;
    }

    setDiscountLoading(true);
    try {
      const result = await validateDiscount({ code, cartItems: apiItems });

      if (!result.valid) {
        setAppliedDiscount(null);
        Alert.error(result.error ?? paymentsDict.discount_invalid);
        return;
      }

      setAppliedDiscount({
        code: result.code ?? code,
        discount_amount: Number(result.discount_amount ?? 0),
      });
    } catch (err) {
      setAppliedDiscount(null);
      Alert.error(err instanceof Error ? err.message : paymentsDict.discount_error);
    } finally {
      setDiscountLoading(false);
    }
  };

  const switchToReservation = async (targetOrderNumber: string) => {
    const res = await fetch("/api/shop/checkout/reserve/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber: targetOrderNumber }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      orderNumber?: string;
      error?: string;
    };
    if (!res.ok || !data.orderNumber)
      throw new Error(data.error || paymentsDict.reservation.switch_error);

    setIsCheckoutCompleted(true);
    clearHold();
    setSubmittedPaymentMethod(null);
    setOrderNumber(data.orderNumber);
  };

  const handleSubmit = async (selectedChoice: CheckoutChoice | null = payment) => {
    if (!campus) {
      Alert.error(dict.error_no_campus);
      return;
    }

    if (isMixedInvalid) {
      Alert.error(dict.error_mixed_invalid);
      return;
    }

    if (!isFreeOrder && !selectedChoice) {
      Alert.error(dict.error_no_payment);
      return;
    }

    if (!termsAccepted) {
      Alert.error(dict.error_terms_required);
      return;
    }
    const validation = validateFormResponses(signupFields, formResponses);
    if (!validation.valid) {
      Alert.error(validation.error);
      return;
    }
    setLoading(true);
    try {
      const effectivePhone = phone.trim() || user.phone || "";
      if (!isFreeOrder && selectedChoice === "mbway" && !effectivePhone) {
        Alert.error(paymentsDict.phone_required);
        setLoading(false);
        return;
      }

      const synced = await syncSession(
        buildReserveFields(
          isFreeOrder || selectedChoice === RESERVATION ? undefined : (selectedChoice ?? undefined)
        )
      );
      if (isFreeOrder || selectedChoice === RESERVATION) {
        await switchToReservation(synced.orderNumber);
      } else {
        setSubmittedPaymentMethod(selectedChoice);
        setOrderNumber(synced.orderNumber);
      }
    } catch (err) {
      Alert.error(err instanceof Error ? err.message : dict.error_submit);
    } finally {
      setLoading(false);
    }
  };

  const handleApplePayDirect = () => {
    if (!campus) {
      Alert.error(dict.error_no_campus);
      return;
    }

    if (!termsAccepted) {
      Alert.error(dict.error_terms_required);
      return;
    }
    const validation = validateFormResponses(signupFields, formResponses);
    if (!validation.valid) {
      Alert.error(validation.error);
      return;
    }

    if (typeof window === "undefined" || !window.isSecureContext) {
      Alert.error(dict.error_apple_pay_context);
      return;
    }

    if (typeof window.ApplePaySession === "undefined") {
      Alert.error(dict.error_apple_pay_unavailable);
      return;
    }

    const ApplePaySession = window.ApplePaySession;
    if (!ApplePaySession.canMakePayments()) {
      Alert.error(dict.error_apple_pay_device);
      return;
    }

    let createdOrderNumber: string | null = null;
    let checkoutId: string | null = null;

    const request: ApplePayPaymentRequest = {
      currencyCode: "EUR",
      countryCode: "PT",
      merchantCapabilities: ["supports3DS"],
      supportedNetworks: ["masterCard", "visa"],
      total: {
        label: "NEIIST",
        amount: total.toFixed(2),
        type: "final",
      },
    };

    const session = new ApplePaySession(3, request);

    session.onvalidatemerchant = async (event) => {
      try {
        setLoading(true);

        const synced = await syncSession(buildReserveFields("apple-pay"));

        createdOrderNumber = synced.orderNumber;

        const checkoutRes = await fetch("/api/shop/sumup/new", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderNumber: createdOrderNumber,
            currency: "EUR",
            checkout_reference: createdOrderNumber,
          }),
        });
        const checkoutData = (await checkoutRes.json()) as CreateCheckoutResponse;
        if (!checkoutRes.ok) throw new Error(checkoutData?.error || dict.error_checkout_create);

        checkoutId = checkoutData.checkoutId ?? null;
        if (!checkoutId) throw new Error(dict.error_checkout_unexpected);

        const merchantRes = await fetch("/api/shop/sumup/apple-pay-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            checkoutId,
            validationUrl: event.validationURL,
            orderNumber: createdOrderNumber,
          }),
        });
        if (!merchantRes.ok) throw new Error(dict.error_applepay_validation);

        const merchantSession = (await merchantRes.json()) as unknown;
        session.completeMerchantValidation(merchantSession);
      } catch (error) {
        session.abort();
        setApplePayResult({
          status: "error",
          message: error instanceof Error ? error.message : dict.error_apple_pay_failed,
        });
        setLoading(false);
      }
    };

    session.onpaymentauthorized = async (event) => {
      try {
        if (!checkoutId || !createdOrderNumber) throw new Error(dict.error_payment_incomplete);

        const res = await fetch("/api/shop/sumup/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            checkoutId,
            orderNumber: createdOrderNumber,
            applePayToken: event.payment.token as ApplePayPaymentToken,
          }),
        });
        const data = (await res.json()) as VerifyCheckoutResponse;

        if (res.ok && data?.ok) {
          session.completePayment(ApplePaySession.STATUS_SUCCESS);
          setIsCheckoutCompleted(true);
          clearHold();
          clearClientCart();
          setApplePayResult({
            status: "success",
            orderNumber: data.orderNumber || createdOrderNumber,
          });
        } else {
          session.completePayment(ApplePaySession.STATUS_FAILURE);
          setApplePayResult({
            status: "error",
            message: data?.error || dict.error_apple_pay_failure,
          });
        }
      } catch (error) {
        session.completePayment(ApplePaySession.STATUS_FAILURE);
        setApplePayResult({
          status: "error",
          message: error instanceof Error ? error.message : dict.error_apple_pay_processing,
        });
      } finally {
        setLoading(false);
      }
    };

    session.oncancel = () => {
      if (checkoutId)
        void fetch("/api/shop/sumup/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkoutId, orderNumber: createdOrderNumber }),
        }).catch(() => {});

      setLoading(false);
    };

    session.begin();
  };

  if (cart.length === 0 && !orderNumber && !applePayResult)
    return (
      <div className={styles.emptyCartContainer}>
        <EmptyState title={dict.empty_cart} />
      </div>
    );

  const pickupOptions = [
    { id: Campus._Alameda, label: dict.campus_alameda },
    { id: Campus._Taguspark, label: dict.campus_taguspark },
  ] as const;

  const paymentOptions: { id: CheckoutChoice; label: string }[] = [
    ...getLocalizedPaymentMethods(["mbway", "sumup"], paymentsDict.methods),
    ...(!hasTickets
      ? [
          {
            id: RESERVATION,
            label: paymentsDict.reservation.label,
          },
        ]
      : []),
  ];
  const isSelectedPaymentAllowed = isFreeOrder || payment !== null;
  const isMbWayMissingPhone = !isFreeOrder && payment === "mbway" && !phone.trim();
  const hasSelectedPayMethod = payment !== null && payment !== "apple-pay";
  const isApplePayAllowed =
    !isFreeOrder && applePayAvailable && ONLINE_PAYMENT_METHODS.includes("apple-pay");
  const showApplePay = isApplePayAllowed && !hasSelectedPayMethod;

  const deliveryMap = new Map<number, { id: number; name: string; estimate: string }>();
  for (const item of cart) {
    const estimate =
      item.product.product_type === ProductType._MERCHANDISE
        ? item.product.estimated_delivery?.trim()
        : undefined;
    if (estimate && !deliveryMap.has(item.product.id)) {
      deliveryMap.set(item.product.id, {
        id: item.product.id,
        name: item.product.name,
        estimate,
      });
    }
  }
  const deliveryProducts = Array.from(deliveryMap.values());
  const uniqueDeliveryEstimates = Array.from(new Set(deliveryProducts.map((p) => p.estimate)));
  const deliveryAccordionTitle =
    uniqueDeliveryEstimates.length === 1 ? uniqueDeliveryEstimates[0] : dict.delivery_estimate;
  const [termsBefore, termsAfter] = dict.terms_checkbox.split("{terms}");

  return (
    <div className={styles.container}>
      <Stack direction="column" gap="lg" className={styles.leftColumn}>
        <Stack direction="column" gap="md">
          <Heading level={5}>{dict.section_personal}</Heading>
          <div className={styles.formGrid}>
            <Input
              type="tel"
              label={dict.phone_label}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={dict.phone_placeholder}
              required={payment === "mbway"}
              requiredMessage={paymentsDict.phone_required}
            />
            {!hasTickets && (
              <Input
                type="text"
                label={dict.nif_label}
                value={nif}
                onChange={(e) => setNif(e.target.value)}
                placeholder={dict.nif_placeholder}
              />
            )}
          </div>
        </Stack>

        <Divider />

        <Stack direction="column" gap="md">
          <Heading level={5}>{hasTickets ? dict.section_campus : dict.section_delivery}</Heading>
          <RadioGroup
            name="campus"
            direction="row"
            value={campus}
            onChange={(val) => setCampus(val as Campus)}>
            {pickupOptions.map((opt) => (
              <Radio key={opt.id} value={opt.id} label={opt.label} />
            ))}
          </RadioGroup>
        </Stack>

        {!isFreeOrder && (
          <>
            <Divider />

            <Stack direction="column" gap="md">
              <Heading level={5}>{dict.section_payment}</Heading>
              <RadioGroup
                name="payment"
                direction="row"
                value={payment ?? ""}
                onChange={(val) => {
                  const next = val as CheckoutChoice;
                  setPayment(next);
                  if (next === "mbway" && !phone.trim()) Alert.warning(paymentsDict.phone_required);
                }}>
                {paymentOptions.map((opt) => (
                  <Radio
                    key={opt.id}
                    value={opt.id}
                    label={opt.label}
                    onClick={() => {
                      if (payment === opt.id) setPayment(null);
                    }}
                  />
                ))}
              </RadioGroup>
            </Stack>
          </>
        )}

        <Divider />

        {signupFields.length > 0 && (
          <>
            <ActivitySignupFields
              fields={signupFields}
              values={formResponses}
              onChange={setFormResponse}
              disabled={loading}
            />
            <Divider />
          </>
        )}

        <Stack direction="column" gap="md">
          <Heading level={5}>{dict.section_notes}</Heading>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={dict.notes_placeholder}
            rows={4}
          />
        </Stack>

        <Field label={dict.discount_label} htmlFor="discount-code">
          <Stack direction="row" gap="sm" align="center">
            <Input
              id="discount-code"
              type="text"
              value={discountCode}
              onChange={(e) => setDiscountCode(e.target.value)}
              placeholder={dict.discount_placeholder}
            />
            <Button
              type="button"
              variant="primary"
              loading={discountLoading}
              onClick={handleApplyDiscount}
              disabled={cart.length === 0}>
              {discountLoading ? dict.validating : dict.apply}
            </Button>
          </Stack>
        </Field>

        <Checkbox
          id="accept-terms"
          checked={termsAccepted}
          onChange={(e) => setTermsAccepted(e.target.checked)}
          label={
            <>
              {termsBefore}
              <Link
                href={`${basePath || ""}/terms`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.termsLink}
                onClick={(e) => e.stopPropagation()}>
                {dict.terms_link_label}
              </Link>
              {termsAfter}
            </>
          }
        />

        {isSelectedPaymentAllowed && (
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onClick={() => handleSubmit()}
            disabled={isAcquiring || !termsAccepted || isMbWayMissingPhone}>
            {loading
              ? dict.processing
              : isFreeOrder
                ? hasTickets
                  ? dict.submit_free_ticket
                  : dict.submit_free
                : payment === RESERVATION
                  ? dict.submit_reservation
                  : dict.submit}
          </Button>
        )}

        {showApplePay && (
          <button
            className={styles.applePayStandaloneButton}
            onClick={handleApplePayDirect}
            disabled={loading || isAcquiring || !termsAccepted}
            aria-label={dict.apple_pay_label}
          />
        )}
      </Stack>

      <div className={styles.rightColumn}>
        <Stack direction="column" gap="lg">
          <Stack
            direction="row"
            align="center"
            justify="between"
            gap="sm"
            className={styles.summaryHeader}>
            <Heading level={3} className={styles.summaryTitle}>
              {dict.summary_title}
            </Heading>
            {hold && !isCheckoutCompleted && (
              <span
                className={`${styles.holdTimer} ${remainingSeconds <= 60 ? styles.holdTimerDanger : ""}`}
                role="status"
                aria-live="off">
                <FiClock aria-hidden="true" />
                {formatTimer(remainingSeconds)}
              </span>
            )}
          </Stack>

          <Stack direction="column" gap="md">
            {cart.map((item) => {
              const variantObj = getCartItemVariant(item);
              const imageSrc = getItemImage(item.product, variantObj);
              return (
                <div
                  key={`${item.product.id}-${item.variantId ?? "default"}`}
                  className={styles.cartItem}>
                  <div className={styles.productImage}>
                    {imageSrc ? (
                      <Image
                        src={imageSrc}
                        alt={item.product.name}
                        width={80}
                        height={80}
                        className={styles.productImg}
                      />
                    ) : (
                      <div className={styles.placeholderImage} />
                    )}
                  </div>
                  <Stack direction="column" gap="sm" className={styles.productDetails}>
                    <Stack direction="row" align="center" justify="between" gap="sm">
                      <Heading level={6} className={styles.summaryTitle}>
                        {item.product.name}
                      </Heading>
                      <span className={styles.productPrice}>
                        {formatMoney(getCartItemUnitPrice(item))} x {item.quantity}
                      </span>
                    </Stack>
                    <VariantTags
                      options={variantObj?.options}
                      label={variantObj?.label}
                      showColorSwatch
                    />
                  </Stack>
                </div>
              );
            })}
          </Stack>

          <Stack direction="column" gap="sm">
            {!hasTickets && (
              <>
                <Stack direction="row" justify="between">
                  <Text size="sm" variant="muted">
                    {dict.subtotal}
                  </Text>
                  <Text size="sm" variant="muted">
                    {formatMoney(subtotal)}
                  </Text>
                </Stack>
                <Stack direction="row" justify="between">
                  <Text size="sm" variant="muted">
                    {dict.iva}
                  </Text>
                  <Text size="sm" variant="muted">
                    {formatMoney(taxes)}
                  </Text>
                </Stack>
              </>
            )}
            {appliedDiscount && discountAmount > 0 && (
              <Stack direction="row" justify="between">
                <Text size="sm" variant="muted">
                  {dict.discount_applied} ({appliedDiscount.code})
                </Text>
                <Text size="sm" variant="muted">
                  -{formatMoney(discountAmount)}
                </Text>
              </Stack>
            )}
            {(!hasTickets || (appliedDiscount && discountAmount > 0)) && <Divider />}
            <Stack direction="row" align="center" justify="between" className={styles.totalLine}>
              <span>{dict.total}</span>
              <strong>{formatMoney(total)}</strong>
            </Stack>
          </Stack>

          {!hasTickets && (
            <Accordion type="multiple" variant="flush">
              <Accordion.Item value="tax">
                <Accordion.Trigger className={styles.accordionTrigger}>
                  {dict.tax_info}
                </Accordion.Trigger>
                <Accordion.Content>
                  <Text size="sm" variant="muted" className={styles.accordionDetail}>
                    {dict.tax_info_detail}
                  </Text>
                </Accordion.Content>
              </Accordion.Item>
              <Accordion.Item value="delivery">
                <Accordion.Trigger className={styles.accordionTrigger}>
                  {deliveryAccordionTitle}
                </Accordion.Trigger>
                <Accordion.Content>
                  <Stack direction="column" gap="sm">
                    {uniqueDeliveryEstimates.length > 1 && (
                      <ul className={styles.deliveryList}>
                        {deliveryProducts.map((p) => (
                          <li key={p.id}>
                            <Text size="sm" variant="muted" className={styles.accordionDetail}>
                              <strong>{p.name}:</strong> {p.estimate}
                            </Text>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Text size="sm" variant="muted" className={styles.accordionDetail}>
                      {dict.delivery_detail}
                    </Text>
                  </Stack>
                </Accordion.Content>
              </Accordion.Item>
            </Accordion>
          )}
        </Stack>
      </div>
      {applePayResult?.status === "success" ? (
        <PaymentOverlay
          state="success"
          title={checkoutOverlayDict.payment_confirmed}
          subtitle={checkoutOverlayDict.order_processed}
          showCloseButton={false}
          primaryAction={{
            label: postCheckoutLabel,
            onClick: () =>
              router.push(
                `${basePath || ""}/${postCheckoutSection}?orderId=${encodeURIComponent(applePayResult.orderNumber)}`
              ),
          }}
        />
      ) : applePayResult?.status === "error" ? (
        <PaymentOverlay
          state="error"
          title={checkoutOverlayDict.payment_error}
          subtitle={applePayResult.message}
          onClose={() => setApplePayResult(null)}
          primaryAction={{
            label: checkoutOverlayDict.retry,
            onClick: () => {
              setApplePayResult(null);
              handleApplePayDirect();
            },
          }}
          secondaryAction={{
            label: checkoutOverlayDict.cancel,
            onClick: () => setApplePayResult(null),
          }}
        />
      ) : (
        <>
          {loading && orderNumber === null && (
            <PaymentOverlay
              state="loading"
              title={dict.processing}
              subtitle={checkoutOverlayDict.wait_moment}
              showCloseButton={false}
            />
          )}
          {orderNumber !== null && (
            <CheckoutPaymentModal
              orderNumber={orderNumber}
              paymentMethod={submittedPaymentMethod}
              customerPhone={phone.trim() || user.phone || undefined}
              locale={locale}
              dict={checkoutOverlayDict}
              pendingPaymentDict={pendingPaymentDict}
              paymentsDict={paymentsDict}
              onCancel={handleCancelOverlay}
              onHoldEnded={handleHoldEnded}
              isTicketOrder={hasTickets}
              basePath={basePath}
            />
          )}
        </>
      )}
    </div>
  );
}
