"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Alert } from "@neiist/ui";
import { CartItem, Product, ProductType, ProductVariant } from "@/types/shop/product";
import { useActivitySignupFields } from "@/components/activities/ActivitySignupFields";
import { validateFormResponses } from "@/utils/calendarUtils";
import { PosShift } from "@/types/shop/pos";
import { Order } from "@/types/shop/order";
import { PaymentMethod, RESERVATION } from "@/types/shop/payment";
import { User } from "@/types/user";
import { PosPaymentConfirmData } from "@/components/shop/pos/modals/PosPaymentModal";
import { CustomerProfile } from "@/components/shop/pos/PosCustomerSection";
import { settlePosOrderAction, settlePosOrdersBatchAction } from "@/actions/shop/orders";
import { getUserPendingOrdersAction } from "@/actions/shop/pos";
import { POS_HOLD_TTL_SECONDS } from "@/types/redis";
import { validateDiscount } from "@/utils/shop/discountUtils";
import { addMoney, subtractMoney } from "@/utils/shop/moneyUtils";
import {
  getProductPosAvailability,
  upsertPosCartItem,
  updatePosCartItemQuantity,
} from "@/utils/shop/posUtils";
import {
  calculateCartSubtotal,
  discardCheckoutHold,
  formatVariantSimple,
  getCartItemVariant,
  toCartOrderItems,
} from "@/utils/shop/shopUtils";
import type { Dictionary } from "@/i18n/dictionaries";

interface PosHoldState {
  orderNumber: string;
  expiresAt: string;
  cartSignature: string;
}

const getCartSignature = (items: CartItem[]) =>
  items
    .map((item) => `${item.product.id}:${item.variantId ?? 0}:${item.quantity}`)
    .sort()
    .join("|");

const getSecondsLeft = (expiresAt: string) =>
  Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 1000));

interface UsePosCheckoutProps {
  products: Product[];
  initialPendingOrder?: Order | null;
  selectedStationId: string;
  activeShift: PosShift | null;
  canOverride?: boolean;
  dict: Dictionary["pos"];
}

export function usePosCheckout({
  products,
  initialPendingOrder,
  selectedStationId,
  activeShift,
  canOverride = false,
  dict,
}: UsePosCheckoutProps) {
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);

  const [customerNif, setCustomerNif] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedCampus, setSelectedCampus] = useState("alameda");
  const [orderNotes, setOrderNotes] = useState("");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [pendingOrderNumber, setPendingOrderNumber] = useState<string | null>(
    initialPendingOrder?.order_number ?? null
  );
  const hasNotifiedPendingOrderRef = useRef<string | null>(null);

  const [pendingOrdersPrompt, setPendingOrdersPrompt] = useState<Order[]>([]);
  const [loadedPendingOrders, setLoadedPendingOrders] = useState<Order[]>(
    initialPendingOrder ? [initialPendingOrder] : []
  );

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [pendingOverride, setPendingOverride] = useState<{
    message: string;
    apply: () => void;
  } | null>(null);

  const [discountCodeInput, setDiscountCodeInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    discount_amount: number;
    discount_type?: "percentage" | "fixed";
    discount_value?: number;
  } | null>(null);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);
  const ticketEventId = useMemo(() => {
    for (const item of cart) {
      if (item.product.product_type === ProductType._EVENT_TICKET)
        return item.product.event_id ?? null;
    }
    return null;
  }, [cart]);

  const { signupFields, formResponses, setFormResponse, resetSignupFields } =
    useActivitySignupFields(pendingOrderNumber ? null : ticketEventId);

  const resetCheckoutFields = useCallback(() => {
    setPendingOrderNumber(null);
    setLoadedPendingOrders([]);
    setCart([]);
    resetSignupFields();
    setCustomer(null);
    setCustomerNif("");
    setCustomerPhone("");
    setOrderNotes("");
    setAppliedDiscount(null);
    setDiscountCodeInput("");
    setPendingOverride(null);
  }, [resetSignupFields]);

  const [posHold, setPosHold] = useState<PosHoldState | null>(null);
  const [holdRemainingSeconds, setHoldRemainingSeconds] = useState(POS_HOLD_TTL_SECONDS);
  const [isAcquiringHold, setIsAcquiringHold] = useState(false);
  const posHoldRef = useRef<PosHoldState | null>(null);
  posHoldRef.current = posHold;
  const isAcquiringHoldRef = useRef(false);

  const cartSignature = useMemo(() => getCartSignature(cart), [cart]);
  const activeHold = posHold?.cartSignature === cartSignature ? posHold : null;

  const clearHold = useCallback((discard = false) => {
    const activeOrderNumber = posHoldRef.current?.orderNumber;
    posHoldRef.current = null;
    if (discard && activeOrderNumber) void discardCheckoutHold(activeOrderNumber);
    setPosHold(null);
  }, []);

  const expirePosHold = useCallback(() => {
    clearHold(true);
    setIsPaymentModalOpen(false);
    resetCheckoutFields();
    Alert.warning(dict.alerts.hold_expired);
  }, [clearHold, resetCheckoutFields, dict.alerts.hold_expired]);

  useEffect(() => {
    return () => {
      const num = posHoldRef.current?.orderNumber;
      if (num) void discardCheckoutHold(num);
    };
  }, []);

  useEffect(() => {
    if (posHold && posHold.cartSignature !== cartSignature) clearHold(true);
  }, [posHold, cartSignature, clearHold]);

  useEffect(() => {
    if (!activeHold || pendingOrderNumber) return;
    const tick = () => {
      const left = getSecondsLeft(activeHold.expiresAt);
      setHoldRemainingSeconds(left);
      if (left <= 0 && !isPaymentModalOpen) expirePosHold();
    };
    tick();
    const timerId = setInterval(tick, 1000);
    return () => clearInterval(timerId);
  }, [activeHold, pendingOrderNumber, isPaymentModalOpen, expirePosHold]);

  const loadPendingOrdersToCart = useCallback(
    (ordersToLoad: Order[], silentToast = false) => {
      if (ordersToLoad.length === 0) return;
      clearHold(true);

      let loadedCart: CartItem[] = [];
      const orderNums: string[] = [];

      for (const ord of ordersToLoad) {
        orderNums.push(ord.order_number);
        for (const it of ord.items || []) {
          const prod = products.find((p) => p.id === it.product_id);
          const resolvedProduct: Product = prod ?? {
            id: it.product_id,
            name: it.product_name,
            price: it.unit_price,
            category: "",
            images: [],
            stock_type: "untracked",
            active: false,
            product_type: it.event_id ? ProductType._EVENT_TICKET : ProductType._MERCHANDISE,
            channels: ["web"],
            event_id: it.event_id ?? null,
            variants: it.variant_id
              ? [
                  {
                    id: it.variant_id,
                    price_modifier: 0,
                    active: false,
                    options: it.variant_options ?? {},
                    label: it.variant_label ?? undefined,
                  },
                ]
              : [],
          };
          const resolvedVariant =
            resolvedProduct.variants?.find((v) => v.id === it.variant_id) ?? null;
          loadedCart = upsertPosCartItem(loadedCart, resolvedProduct, resolvedVariant, it.quantity);
        }
      }

      setCart(loadedCart);
      setLoadedPendingOrders(ordersToLoad);
      setPendingOrderNumber(orderNums.join(", "));

      const first = ordersToLoad[0];
      const firstIstid = first.user_istid;
      if (firstIstid) {
        setCustomer((prev) =>
          prev?.istid === firstIstid
            ? prev
            : {
                istid: firstIstid,
                name: first.customer_name || firstIstid,
                email: first.customer_email || "",
                phone: first.customer_phone || "",
                isGuest: false,
              }
        );
      } else if (first.customer_name) {
        setCustomer({
          istid: null,
          name: first.customer_name,
          email: first.customer_email || "",
          phone: first.customer_phone || "",
          isGuest: true,
        });
      }

      if (first.customer_nif) setCustomerNif(first.customer_nif);
      if (first.customer_phone) setCustomerPhone(first.customer_phone);
      if (first.campus) setSelectedCampus(first.campus);
      if (first.notes) setOrderNotes(first.notes);

      setPendingOrdersPrompt([]);

      if (!silentToast) {
        Alert.info(
          ordersToLoad.length === 1
            ? dict.alerts.reservation_loaded.replace("{number}", orderNums[0])
            : dict.alerts.reservations_loaded.replace("{numbers}", orderNums.join(", "))
        );
      }
    },
    [products, clearHold, dict.alerts.reservation_loaded, dict.alerts.reservations_loaded]
  );

  // Initialize cart and customer when initialPendingOrder is provided
  useEffect(() => {
    if (!initialPendingOrder) return;
    loadPendingOrdersToCart([initialPendingOrder], true);

    if (hasNotifiedPendingOrderRef.current !== initialPendingOrder.order_number) {
      hasNotifiedPendingOrderRef.current = initialPendingOrder.order_number;
      Alert.info(
        dict.alerts.processing_pending.replace("{number}", initialPendingOrder.order_number)
      );
    }
  }, [initialPendingOrder, loadPendingOrdersToCart, dict.alerts.processing_pending]);

  const handleClearPendingOrder = () => {
    clearHold(true);
    resetCheckoutFields();
    Alert.info(dict.alerts.reservation_discarded);
  };

  // Guest modal confirmation
  const handleConfirmGuest = (guest: { name: string; email: string; phone: string }) => {
    clearHold(true);
    setCustomer({
      istid: null,
      name: guest.name,
      email: guest.email,
      phone: guest.phone,
      isGuest: true,
    });
    setCustomerPhone(guest.phone);
    setIsGuestModalOpen(false);
    Alert.success(dict.alerts.guest_selected.replace("{name}", guest.name));
  };

  const runWithOverride = useCallback(
    (product: Product, variant: ProductVariant | null, targetQty: number, apply: () => void) => {
      const { isDeadlinePassed, isOutOfStock, exceedsStock, availableStock } =
        getProductPosAvailability(product, Date.now(), variant, targetQty);
      const reason = isDeadlinePassed
        ? dict.alerts.deadline_expired
        : isOutOfStock
          ? dict.alerts.out_of_stock
          : exceedsStock
            ? dict.alerts.exceeds_stock.replace("{available}", String(availableStock ?? 0))
            : null;

      if (!reason) return apply();
      if (!canOverride) return Alert.error(reason);

      const { text } = variant ? formatVariantSimple(variant.options, variant.label) : { text: "" };
      const item = text ? `${product.name} (${text})` : product.name;
      setPendingOverride({
        message: dict.alerts.override_confirm_message
          .replace("{item}", item)
          .replace("{reason}", reason),
        apply,
      });
    },
    [
      canOverride,
      dict.alerts.deadline_expired,
      dict.alerts.out_of_stock,
      dict.alerts.exceeds_stock,
      dict.alerts.override_confirm_message,
    ]
  );

  const addToCart = useCallback(
    (product: Product, variant: ProductVariant | null) => {
      if (pendingOrderNumber) {
        Alert.error(dict.alerts.reservation_locked_cart);
        return;
      }

      if (product.product_type === ProductType._EVENT_TICKET) {
        const existingTicket = cart.find(
          (it) => it.product.product_type === ProductType._EVENT_TICKET
        );
        if (existingTicket) {
          Alert.error(dict.alerts.ticket_single);
          return;
        }
        if (cart.length > 0) {
          Alert.error(dict.alerts.ticket_mixed);
          return;
        }
      } else {
        const hasTicket = cart.some((it) => it.product.product_type === ProductType._EVENT_TICKET);
        if (hasTicket) {
          Alert.error(dict.alerts.ticket_locked);
          return;
        }
      }

      const existingQty =
        cart.find(
          (it) => it.product.id === product.id && (it.variantId ?? null) === (variant?.id ?? null)
        )?.quantity ?? 0;

      runWithOverride(product, variant, existingQty + 1, () => {
        setCart((prev) => upsertPosCartItem(prev, product, variant));
      });
    },
    [
      cart,
      pendingOrderNumber,
      runWithOverride,
      dict.alerts.reservation_locked_cart,
      dict.alerts.ticket_locked,
      dict.alerts.ticket_mixed,
      dict.alerts.ticket_single,
    ]
  );

  const updateQuantity = (index: number, delta: number) => {
    if (pendingOrderNumber) {
      Alert.error(dict.alerts.reservation_quantity_locked);
      return;
    }
    if (delta > 0) {
      const item = cart[index];
      if (!item) return;
      runWithOverride(item.product, getCartItemVariant(item) ?? null, item.quantity + delta, () => {
        setCart((prev) => updatePosCartItemQuantity(prev, index, delta));
      });
      return;
    }
    setCart((prev) => updatePosCartItemQuantity(prev, index, delta));
  };

  const removeFromCart = (index: number) => {
    if (pendingOrderNumber) return;
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const subtotalAmount = useMemo(() => {
    if (loadedPendingOrders.length > 0)
      return loadedPendingOrders.reduce((sum, o) => addMoney(sum, o.total_amount), 0);

    return calculateCartSubtotal(cart);
  }, [cart, loadedPendingOrders]);

  const totalAmount = useMemo(() => {
    if (loadedPendingOrders.length > 0) return subtotalAmount;
    if (!appliedDiscount) return subtotalAmount;
    return Math.max(0, subtractMoney(subtotalAmount, appliedDiscount.discount_amount || 0));
  }, [subtotalAmount, appliedDiscount, loadedPendingOrders.length]);

  useEffect(() => {
    setAppliedDiscount(null);
  }, [cart, customer?.istid]);

  const handleApplyDiscount = async () => {
    const codeToValidate = discountCodeInput.trim().toUpperCase();
    if (!codeToValidate) return;
    if (cart.length === 0) {
      Alert.error(dict.alerts.discount_add_items);
      return;
    }
    setIsApplyingDiscount(true);
    try {
      const res = await validateDiscount({
        code: codeToValidate,
        cartItems: toCartOrderItems(cart),
        targetIstid: customer?.istid || null,
      });

      if (!res.valid) {
        Alert.error(res.error || dict.alerts.discount_invalid);
        return;
      }

      setAppliedDiscount({
        code: res.code || codeToValidate,
        discount_amount: res.discount_amount ?? 0,
        discount_type: res.discount_type,
        discount_value: res.discount_value,
      });
      Alert.success(dict.alerts.discount_applied.replace("{code}", res.code || codeToValidate));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : dict.alerts.discount_error;
      Alert.error(msg);
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  const handleRemoveDiscount = () => {
    setAppliedDiscount(null);
    setDiscountCodeInput("");
  };

  // Handle final payment submission from PosPaymentModal
  const handleConfirmOrderPayment = async (data: PosPaymentConfirmData) => {
    if (cart.length === 0) return;

    const effectiveOrderNumber = data.orderNumber || pendingOrderNumber || activeHold?.orderNumber;
    const isLoadedPending = loadedPendingOrders.length > 0 || Boolean(initialPendingOrder);

    if (isLoadedPending) {
      const ordersToSettle =
        loadedPendingOrders.length > 0
          ? loadedPendingOrders
          : initialPendingOrder
            ? [initialPendingOrder]
            : [];

      if (data.paymentStatus === "successful") {
        const orderNumbers = ordersToSettle.map((o) => o.order_number);
        const ref = data.reference || null;

        if (ordersToSettle.length > 1) {
          await settlePosOrdersBatchAction({
            orderNumbers,
            paymentMethod: data.method as PaymentMethod,
            paymentReference: ref,
            shiftId: activeShift?.id,
          });
          return {
            orderNumber: orderNumbers.join(", "),
            isReservation: false,
          };
        } else {
          const ord = ordersToSettle[0];
          await settlePosOrderAction({
            orderNumber: ord.order_number,
            paymentMethod: data.method as PaymentMethod,
            paymentReference: ref,
            shiftId: activeShift?.id,
          });

          return {
            orderNumber: ord.order_number,
            isReservation: false,
          };
        }
      } else {
        return {
          orderNumber: ordersToSettle.map((o) => o.order_number).join(", "),
          isReservation: true,
        };
      }
    }

    if (!isLoadedPending && !customer) {
      Alert.error(dict.alerts.customer_required);
      throw new Error(dict.alerts.customer_required);
    }

    const isReservation = data.method === RESERVATION || data.paymentStatus === "pending";
    if (isReservation && (!canOverride || isLoadedPending))
      throw new Error(dict.payment.settle_error);

    const payload = {
      order_number: effectiveOrderNumber || undefined,
      order_source: "pos",
      user_istid: customer?.istid || undefined,
      guest_checkout: customer?.isGuest || false,
      customer_name: customer?.name || (customer?.isGuest ? "Cliente Externo" : "Cliente POS"),
      customer_email: customer?.email || undefined,
      customer_phone: customerPhone || undefined,
      customer_nif: customerNif || undefined,
      campus: selectedCampus,
      notes: orderNotes || undefined,
      shift_id: activeShift?.id,
      station_id: selectedStationId,
      discount_code: appliedDiscount?.code || undefined,
      form_responses: signupFields.length > 0 ? formResponses : undefined,
      stock_override: false,
      is_reservation: isReservation,
      payment_method: isReservation ? undefined : data.method,
      items: cart.map((it) => ({
        product_id: it.product.id,
        variant_id: it.variantId ?? null,
        quantity: it.quantity,
        deliver_now: false,
      })),
      payment: isReservation
        ? undefined
        : {
            method: data.method,
            status: data.paymentStatus,
            reference: data.reference || undefined,
            shift_id: activeShift?.id,
          },
    };

    const res = await fetch("/api/shop/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const resData = await res.json();
    if (!res.ok) {
      throw new Error(resData.error || dict.payment.sale_error);
    }

    return {
      orderNumber: resData.order_number,
      isReservation,
    };
  };

  const handleOpenPaymentModal = useCallback(async () => {
    if (loadedPendingOrders.length > 0 || Boolean(initialPendingOrder)) {
      setIsPaymentModalOpen(true);
      return;
    }
    if (!customer) {
      Alert.error(dict.alerts.customer_required);
      return;
    }
    const validation = validateFormResponses(signupFields, formResponses);
    if (!validation.valid) {
      Alert.error(validation.error);
      return;
    }
    if (isAcquiringHoldRef.current) return;
    isAcquiringHoldRef.current = true;
    setIsAcquiringHold(true);
    try {
      const res = await fetch("/api/shop/checkout/reserve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: toCartOrderItems(cart),
          order_source: "pos",
          orderNumber: activeHold?.orderNumber,
          user_istid: customer.isGuest ? null : customer.istid,
          customer_name: customer.name,
          customer_email: customer.email || null,
          customer_phone: customerPhone || customer.phone || null,
          customer_nif: customerNif || null,
          campus: selectedCampus,
          notes: orderNotes || null,
          discount_code: appliedDiscount?.code || null,
          form_responses: signupFields.length > 0 ? formResponses : undefined,
          shift_id: activeShift?.id || null,
          stock_override: false,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        orderNumber?: string;
        expiresAt?: string;
        error?: string;
      };
      if (!res.ok || !data.orderNumber || !data.expiresAt)
        throw new Error(data.error || dict.payment.sale_error);

      if (totalAmount === 0) {
        await settlePosOrderAction({
          orderNumber: data.orderNumber,
          paymentMethod: "other",
          paymentReference: appliedDiscount?.code || data.orderNumber,
          shiftId: activeShift?.id ?? null,
        });
        clearHold();
        resetCheckoutFields();
        Alert.success(dict.payment.success_sale);
        return;
      }

      setPosHold({
        orderNumber: data.orderNumber,
        expiresAt: data.expiresAt,
        cartSignature,
      });
      setHoldRemainingSeconds(getSecondsLeft(data.expiresAt));
      setIsPaymentModalOpen(true);
    } catch (err: unknown) {
      Alert.error(err instanceof Error ? err.message : dict.payment.sale_error);
    } finally {
      isAcquiringHoldRef.current = false;
      setIsAcquiringHold(false);
    }
  }, [
    loadedPendingOrders.length,
    initialPendingOrder,
    customer,
    cart,
    cartSignature,
    activeHold?.orderNumber,
    customerPhone,
    customerNif,
    selectedCampus,
    orderNotes,
    appliedDiscount?.code,
    signupFields,
    formResponses,
    activeShift?.id,
    totalAmount,
    clearHold,
    resetCheckoutFields,
    dict.alerts.customer_required,
    dict.payment.sale_error,
    dict.payment.success_sale,
  ]);

  const handleFinishSale = () => {
    clearHold();
    resetCheckoutFields();
    setIsPaymentModalOpen(false);
  };

  const handleSelectUser = async (u: User | null) => {
    clearHold(true);
    if (u) {
      setCustomer({
        istid: u.istid,
        name: u.name,
        email: u.email,
        phone: u.phone || undefined,
        photo: u.photo,
        isGuest: false,
      });
      if (u.phone) setCustomerPhone(u.phone);

      if (!pendingOrderNumber) {
        try {
          const pendingOrders = await getUserPendingOrdersAction(u.istid);
          if (pendingOrders && pendingOrders.length > 0) {
            setPendingOrdersPrompt(pendingOrders);
          }
        } catch (err) {
          console.error("Error fetching pending orders for user:", err);
        }
      }
    } else {
      setCustomer(null);
    }
  };

  const pendingOrderNumbers = useMemo(
    () => loadedPendingOrders.map((o) => o.order_number),
    [loadedPendingOrders]
  );

  return {
    customer,
    setCustomer,
    isGuestModalOpen,
    setIsGuestModalOpen,
    customerNif,
    setCustomerNif,
    customerPhone,
    setCustomerPhone,
    selectedCampus,
    setSelectedCampus,
    orderNotes,
    setOrderNotes,
    cart,
    setCart,
    pendingOrderNumber,
    pendingOrderNumbers,
    pendingOrdersPrompt,
    setPendingOrdersPrompt,
    isPaymentModalOpen,
    setIsPaymentModalOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    holdOrderNumber: activeHold?.orderNumber ?? null,
    holdRemainingSeconds: activeHold && !pendingOrderNumber ? holdRemainingSeconds : null,
    isAcquiringHold,
    handleOpenPaymentModal,
    expirePosHold,
    subtotalAmount,
    totalAmount,
    appliedDiscount,
    discountCodeInput,
    setDiscountCodeInput,
    isApplyingDiscount,
    handleApplyDiscount,
    handleRemoveDiscount,
    handleClearPendingOrder,
    loadPendingOrdersToCart,
    handleConfirmGuest,
    handleConfirmOrderPayment,
    handleFinishSale,
    handleSelectUser,
    pendingOverride,
    setPendingOverride,
    signupFields,
    formResponses,
    setFormResponse,
  };
}
