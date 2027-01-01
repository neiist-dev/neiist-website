"use client";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  useCallback,
  useMemo,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  DropdownMenu,
  Heading,
  Input,
  InputDateDialog,
  Modal,
  Text,
  Textarea,
  type ColumnDef,
} from "@neiist/ui";
import styles from "@/styles/components/shop/manage/modals/OrderDetailsOverlay.module.css";
import { Order, OrderItem } from "@/types/shop/order";
import { OrderStatus } from "@/types/shop/orderStatus";
import {
  getLocalizedOrderStatusLabel,
  getOrderEmailKind,
  getOrderProgressSteps,
  getStatusLabel,
  canTransitionOrderStatus,
  isCashPayment,
  isTicketOrder,
  isTicketOrderItem,
  getCancelOrderNotice,
  formatPickupDeadline,
  getOrderPickupDeadlineSummary,
} from "@/utils/shop/orderStatusUtils";
import { FaCalendarAlt, FaCheck, FaExclamationTriangle } from "react-icons/fa";
import {
  FiChevronDown,
  FiChevronUp,
  FiClock,
  FiMail,
  FiPackage,
  FiRefreshCw,
  FiTruck,
} from "react-icons/fi";
import { getColorFromOptions, formatVariantSimple, getPaymentLabel } from "@/utils/shop/shopUtils";
import { lineTotalMoney } from "@/utils/shop/moneyUtils";
import { getCampusSchedule } from "@/types/schedule";
import { FaArrowRightLong } from "react-icons/fa6";
import { LuTicket, LuClock, LuCircleCheck, LuTruck } from "react-icons/lu";
import CampusScheduleOverlay from "./CampusScheduleOverlay";
import type { Dictionary } from "@/i18n/dictionaries";
import {
  setOrderItemStatusAction,
  setOrderStatusAction,
  updateOrderAction,
  updateOrderItemsPickupDeadlineAction,
  cancelOrderAction,
  resendOrderEmailAction,
  retryOrderEventHookAction,
} from "@/actions/shop/orders";

function getStatusBadgeVariant(
  status: string
): "primary" | "secondary" | "tertiary" | "quaternary" | "outline" | "danger" {
  switch (status) {
    case "paid":
    case "completed":
    case "delivered":
      return "primary";
    case "ready":
      return "secondary";
    case "pending":
    case "processing":
      return "tertiary";
    case "cancelled":
    case "failed":
      return "danger";
    default:
      return "outline";
  }
}

function getPaymentDisplay(order: Order, dict: Dictionary["order_details"]) {
  if (isTicketOrder(order) && order.total_amount === 0) return dict.free_ticket_label;
  if (!order.payment_method) return "";

  return getPaymentLabel(order.payment_method, dict.payment_methods);
}

function getPaymentButtonLabel(dict: Dictionary["order_details"], order?: Order | null): string {
  const isUnpaid = !order?.paid_at || order.status === "pending";
  return isUnpaid ? dict.register_payment : dict.finalize_order;
}

type InlineTextField = "nif" | "customer_name" | "customer_email" | "customer_phone";

type OrderDetailRow =
  | { kind: "item"; key: string; item: OrderItem }
  | { kind: "discount"; key: string; code: string; amount: number };

interface OrderDetailOverlayProps {
  order: Order | null;
  canManage?: boolean;
  canDeliver?: boolean;
  canDelete?: boolean;
  basePath: string;
  dict: Dictionary["order_details"];
}

export default function OrderDetailOverlay({
  order: initialOrder,
  canManage = false,
  canDeliver = false,
  canDelete = false,
  basePath,
  dict,
}: OrderDetailOverlayProps) {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: ReactNode;
    isDestructive?: boolean;
    onConfirm: () => void | Promise<void>;
  } | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState("");
  const [editingField, setEditingField] = useState<InlineTextField | null>(null);
  const [fieldDraft, setFieldDraft] = useState("");
  const [savingInline, setSavingInline] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  const [emailSending, setEmailSending] = useState(false);
  const [retryingHook, setRetryingHook] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
  const [deadlineDialog, setDeadlineDialog] = useState<{
    mode: "ready-order" | "ready-item" | "edit-item";
    item?: OrderItem;
    initialDate: string;
  } | null>(null);

  const locale = basePath.split("/")[1] || "pt";

  const paymentButtonLabel = getPaymentButtonLabel(dict, order);

  useEffect(() => {
    setOrder(initialOrder);
    setEditingNotes(false);
    setEditingField(null);
  }, [initialOrder]);

  useEffect(() => {
    if (order?.notes && String(order.notes).trim() !== "") {
      setNotesOpen(true);
    } else {
      setNotesOpen(false);
    }
  }, [order?.notes]);

  const deadlineSummary = useMemo(
    () => (order ? getOrderPickupDeadlineSummary(order) : null),
    [order]
  );

  const isDeadlineAlert = Boolean(
    deadlineSummary && (deadlineSummary.isNear || deadlineSummary.isOverdue)
  );

  useEffect(() => {
    if (!order || canManage || !isDeadlineAlert || !deadlineSummary?.earliest) return;
    const formatted = formatPickupDeadline(deadlineSummary.earliest);
    if (!formatted) return;

    const message = deadlineSummary.isOverdue
      ? dict.pickup_deadline_overdue_toast.replace("{date}", formatted)
      : dict.pickup_toast.replace("{date}", formatted);

    const toastId = Alert.warning(message, { duration: Infinity });
    return () => {
      Alert.dismiss(toastId);
    };
  }, [
    order,
    canManage,
    isDeadlineAlert,
    deadlineSummary,
    locale,
    dict.pickup_toast,
    dict.pickup_deadline_overdue_toast,
  ]);

  const handleCloseImmediate = useCallback(() => {
    router.push(basePath, { scroll: false });
  }, [router, basePath]);

  const handleStatusChange = async (status: OrderStatus, pickupDeadline?: string) => {
    if (!order) return;
    try {
      const result = await setOrderStatusAction(
        order.order_number,
        status,
        pickupDeadline ? { pickupDeadline } : undefined
      );
      setOrder(result.order);
      router.refresh();
      if ((status === "ready" || status === "delivered") && result.emailFailed) {
        Alert.warning(dict.email_send_failed_warning);
      } else {
        Alert.success(dict.status_updated);
      }
    } catch {
      Alert.error(dict.error_update_status);
    }
  };

  const handleInlineUpdate = async (
    updates: Record<string, unknown>,
    successMessage: string,
    errorMessage: string
  ) => {
    if (!order || savingInline) return;
    setSavingInline(true);
    try {
      const updated = await updateOrderAction(order.order_number, updates);
      setOrder(updated);
      router.refresh();
      Alert.success(successMessage);
    } catch {
      Alert.error(errorMessage);
    } finally {
      setSavingInline(false);
    }
  };

  const handleCampusChange = async (nextCampus: string) => {
    if (!order || nextCampus === (order.campus ?? "")) return;
    await handleInlineUpdate(
      { campus: nextCampus || null },
      dict.order_updated,
      dict.error_update_order
    );
  };

  const handleStartEditField = (field: InlineTextField, currentValue: string) => {
    setEditingField(field);
    setFieldDraft(currentValue);
  };

  const handleSaveField = async () => {
    const field = editingField;
    setEditingField(null);
    if (!order || !field) return;

    const trimmed = fieldDraft.trim();
    const currentValues: Record<InlineTextField, string> = {
      nif: order.customer_nif ?? "",
      customer_name: order.customer_name ?? "",
      customer_email: order.customer_email ?? "",
      customer_phone: order.customer_phone ?? "",
    };
    if (trimmed === currentValues[field]) return;
    if (field === "customer_name" && !trimmed) return;

    const payloadKey = field === "nif" ? "nif" : field;
    await handleInlineUpdate(
      { [payloadKey]: trimmed || null },
      dict.order_updated,
      dict.error_update_order
    );
  };

  const handleFieldKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") void handleSaveField();
    else if (event.key === "Escape") setEditingField(null);
  };

  const handleStartEditNotes = () => {
    setNotesDraft(order?.notes ?? "");
    setEditingNotes(true);
  };

  const handleNotesKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape") setEditingNotes(false);
  };

  const handleNotesTriggerKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") handleStartEditNotes();
  };

  const handleSaveNotes = async () => {
    setEditingNotes(false);
    if (!order || notesDraft === (order.notes ?? "")) return;
    await handleInlineUpdate({ notes: notesDraft }, dict.success_save_notes, dict.error_save_notes);
  };

  const handleUserCancel = async () => {
    if (!order) return;
    try {
      await cancelOrderAction(order.order_number);
      setOrder({ ...order, status: "cancelled" });
      router.refresh();
      Alert.success(dict.order_cancelled);
    } catch {
      Alert.error(dict.error_cancel);
    }
  };

  const handleRedirectToPos = () => {
    if (!order) return;
    router.push(`/${locale}/shop/pos?orderNumber=${encodeURIComponent(order.order_number)}`);
  };

  const handleResendEmail = async () => {
    if (!order) return;
    setEmailSending(true);
    try {
      const res = await resendOrderEmailAction(order.order_number);
      if (res.success) {
        Alert.success(dict.email_resent);
      } else {
        Alert.error(dict.error_resend_email);
      }
    } catch (err: unknown) {
      Alert.error(err instanceof Error ? err.message : dict.error_resend_email);
    } finally {
      setEmailSending(false);
    }
  };

  const handleRetryHook = async () => {
    if (!order) return;
    setRetryingHook(true);
    try {
      const res = await retryOrderEventHookAction(order.order_number);
      if (res.success) {
        Alert.success(dict.item_updated);
      } else {
        Alert.error(dict.error_item_update);
      }
    } catch (err: unknown) {
      Alert.error(err instanceof Error ? err.message : dict.error_item_update);
    } finally {
      setRetryingHook(false);
    }
  };

  const handleItemStatusChange = async (
    itemId: number,
    newStatus: OrderStatus,
    pickupDeadline?: string
  ) => {
    setUpdatingItemId(itemId);
    try {
      const result = await setOrderItemStatusAction(
        itemId,
        newStatus,
        pickupDeadline ? { pickupDeadline } : undefined
      );
      if (result) {
        setOrder(result.order);
        router.refresh();
        if (newStatus === "ready" && result.emailFailed) {
          Alert.warning(dict.email_send_failed_warning);
        } else {
          Alert.success(dict.item_updated);
        }
      }
    } catch {
      Alert.error(dict.error_item_update);
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleOpenEditItemDeadline = (item: OrderItem) => {
    setDeadlineDialog({
      mode: "edit-item",
      item,
      initialDate: item.pickup_deadline ?? "",
    });
  };

  const getDeadlineDialogTitle = () => {
    if (deadlineDialog?.mode === "edit-item") return dict.edit_pickup_deadline;
    if (deadlineDialog?.mode === "ready-item") return dict.ready_item_dialog_title;
    return dict.ready_dialog_title;
  };

  const handleConfirmDeadlineDialog = async (dateValue: string | null) => {
    const dialog = deadlineDialog;
    setDeadlineDialog(null);
    if (!dialog || !dateValue || !dateValue.trim()) return;

    if (dialog.mode === "ready-order") {
      await handleStatusChange("ready", dateValue);
      return;
    }

    const item = dialog.item;
    if (!order || !item || typeof item.id !== "number") return;

    if (dialog.mode === "ready-item") {
      await handleItemStatusChange(item.id, "ready", dateValue);
      return;
    }

    setUpdatingItemId(item.id);
    try {
      const result = await updateOrderItemsPickupDeadlineAction({
        orderNumber: order.order_number,
        itemIds: [item.id],
        pickupDeadline: dateValue,
      });
      setOrder(result.order);
      router.refresh();
      if (result.updatedCount === 0) {
        Alert.info(dict.item_updated);
      } else if (result.emailFailed) {
        Alert.warning(dict.email_send_failed_warning);
      } else {
        Alert.success(dict.item_updated);
      }
    } catch {
      Alert.error(dict.error_item_update);
    } finally {
      setUpdatingItemId(null);
    }
  };

  if (!order) return null;

  const emailKind = getOrderEmailKind(order);
  const isTicket = isTicketOrder(order);
  const isCancelled = order.status === "cancelled";
  const isPaidOrBeyond = ["paid", "ready", "delivered"].includes(order.status);
  const hasEventHook = order.items.some((i) => !!i.event_hook);

  const physicalItems = order.items.filter((item) => !isTicketOrderItem(item));

  const undeliveredPhysicalItems = physicalItems.filter((item) => item.status !== "delivered");

  const showActionsColumn = canManage || canDeliver || isTicket;

  const progressSteps = getOrderProgressSteps(isTicket);

  const getStepLabel = (step: OrderStatus) => {
    if (isTicket && step === "paid") return dict.ticket_confirmed;
    if (step === "pending") return dict.step_pending;
    if (step === "paid") return dict.step_paid;
    if (step === "ready") return dict.step_ready;
    if (step === "delivered") return dict.step_delivered;
    return dict.status[step];
  };

  const activeStepIndex = progressSteps.indexOf(order.status);
  const progressWidth =
    progressSteps.length > 0 && activeStepIndex >= 0
      ? `${((activeStepIndex + 1) / progressSteps.length) * 100}%`
      : "0%";
  const progressBarStyle: CSSProperties = {
    "--progress-width": progressWidth,
  } as CSSProperties;

  const confirmOrderStatus = (status: OrderStatus) => {
    const statusLabel = getStatusLabel(status, dict.status, {
      isTicket,
      ticketConfirmedLabel: dict.ticket_confirmed,
    });
    const statusPrompt = dict.confirm_status.replace("{status}", statusLabel);
    const refundReminder = status === "cancelled" ? getCancelOrderNotice([order], dict) : null;
    const baseMessage = status === "cancelled" ? dict.confirm_cancel : statusPrompt;
    setPendingConfirm({
      title: status === "cancelled" ? dict.cancel_order : statusPrompt,
      message: refundReminder ? `${baseMessage} ${refundReminder}` : baseMessage,
      isDestructive: status === "cancelled",
      onConfirm: () => handleStatusChange(status),
    });
  };

  const canSetPaid = canManage && canTransitionOrderStatus(order.status, "paid", isTicket);
  const canSetReady =
    canManage && !isTicket && canTransitionOrderStatus(order.status, "ready", isTicket);
  const canSetDelivered =
    (canManage || canDeliver) &&
    !isTicket &&
    undeliveredPhysicalItems.length > 1 &&
    canTransitionOrderStatus(order.status, "delivered", isTicket);
  const canCancel =
    canTransitionOrderStatus(order.status, "cancelled", isTicket) &&
    (order.status === "pending" ? canManage || canDelete : canDelete);
  const userCanCancel =
    !canManage &&
    !canDelete &&
    (order.status === "pending" ||
      (isTicket && order.total_amount === 0 && order.status === "paid"));

  const paymentDisplay = getPaymentDisplay(order, dict);
  const canInlineEditGuest = canManage && !isCancelled && !order.user_istid;

  const renderInlineTextField = (
    field: InlineTextField,
    currentValue: string | undefined,
    editable: boolean,
    inputType: "text" | "email" | "tel" = "text"
  ) => {
    if (editable && editingField === field) {
      return (
        <Input
          type={inputType}
          value={fieldDraft}
          onChange={(e) => setFieldDraft(e.target.value)}
          onBlur={() => void handleSaveField()}
          onKeyDown={handleFieldKeyDown}
          disabled={savingInline}
          autoFocus
        />
      );
    }
    if (editable) {
      return (
        <button
          type="button"
          className={styles.inlineEditable}
          onClick={() => handleStartEditField(field, currentValue ?? "")}>
          {currentValue || "-"}
        </button>
      );
    }
    return <Text size="md">{currentValue || "-"}</Text>;
  };

  const itemRows: OrderDetailRow[] = order.items.map((item, idx) => ({
    kind: "item",
    key: `${item.product_id}-${item.variant_id ?? item.variant_label ?? idx}`,
    item,
  }));
  if (order.discount_amount != null && Number(order.discount_amount) > 0) {
    itemRows.push({
      kind: "discount",
      key: "discount",
      code: order.discount_code || "-",
      amount: Number(order.discount_amount),
    });
  }

  const renderItemActions = (row: OrderDetailRow) => {
    if (row.kind === "discount") return null;
    const { item } = row;
    if (isTicketOrderItem(item)) {
      if (!item.event_id) return null;
      return (
        <DropdownMenu.Item
          icon={<LuTicket size={14} />}
          onClick={() =>
            router.push(`/${locale}/activities/${item.event_id}/ticket?from=my-tickets`)
          }>
          {dict.view_ticket}
        </DropdownMenu.Item>
      );
    }
    if ((!canManage && !canDeliver) || item.id == null) return null;
    if (item.status === "paid" && canManage) {
      return (
        <DropdownMenu.Item
          icon={<FiPackage size={14} />}
          disabled={updatingItemId === item.id}
          onClick={() => setDeadlineDialog({ mode: "ready-item", item, initialDate: "" })}>
          {dict.mark_ready}
        </DropdownMenu.Item>
      );
    }
    if (item.status === "ready") {
      return (
        <>
          {canManage && (
            <DropdownMenu.Item
              icon={<FiClock size={14} />}
              disabled={updatingItemId === item.id}
              onClick={() => handleOpenEditItemDeadline(item)}>
              {dict.edit_pickup_deadline}
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Item
            icon={<FiTruck size={14} />}
            disabled={updatingItemId === item.id}
            onClick={() =>
              setPendingConfirm({
                title: dict.mark_delivered,
                message: dict.confirm_item_status
                  .replace("{product}", item.product_name)
                  .replace("{status}", dict.status.delivered),
                onConfirm: () => handleItemStatusChange(item.id!, "delivered"),
              })
            }>
            {dict.deliver}
          </DropdownMenu.Item>
        </>
      );
    }
    return null;
  };

  const itemColumns: ColumnDef<OrderDetailRow>[] = [
    {
      id: "product",
      header: dict.col_product,
      cell: (row) =>
        row.kind === "discount" ? (
          <em>{dict.discount_label}</em>
        ) : (
          <strong>{row.item.product_name}</strong>
        ),
    },
    {
      id: "variant",
      header: dict.col_variant,
      cell: (row) => {
        if (row.kind === "discount") return row.code;
        const colorInfo = getColorFromOptions(
          row.item.variant_options ?? undefined,
          row.item.variant_label ?? undefined
        );
        const variantTextFallback =
          formatVariantSimple(
            row.item.variant_options ?? undefined,
            row.item.variant_label ?? undefined
          ).text || "-";
        return colorInfo.hex ? (
          <>
            <span
              className={styles.variantColorSwatch}
              style={{ backgroundColor: colorInfo.hex }}
              title={colorInfo.name || colorInfo.hex}
            />
            {variantTextFallback}
          </>
        ) : (
          variantTextFallback
        );
      },
    },
    {
      id: "qty",
      header: dict.col_qty,
      align: "center",
      cell: (row) => (row.kind === "discount" ? 1 : row.item.quantity),
    },
    {
      id: "status",
      header: dict.col_status,
      align: "center",
      cell: (row) => {
        if (row.kind === "discount") return "-";
        const { item } = row;
        return (
          <Badge size="sm" variant={getStatusBadgeVariant(item.status || order.status)}>
            {getStatusLabel((item.status as OrderStatus) || order.status, dict.status, {
              isTicket: isTicketOrderItem(item),
              ticketConfirmedLabel: dict.ticket_confirmed,
            }) ??
              item.status ??
              dict.status[order.status]}
          </Badge>
        );
      },
    },
    {
      id: "price",
      header: dict.col_price,
      align: "end",
      cell: (row) =>
        row.kind === "discount"
          ? `-${row.amount.toFixed(2)}€`
          : `${row.item.unit_price.toFixed(2)}€`,
    },
    {
      id: "total",
      header: dict.col_total,
      align: "end",
      cell: (row) =>
        row.kind === "discount"
          ? `-${row.amount.toFixed(2)}€`
          : `${lineTotalMoney(row.item.unit_price, 0, row.item.quantity).toFixed(2)}€`,
    },
  ];

  return (
    <>
      <Modal
        open={!!order}
        onClose={handleCloseImmediate}
        size="xl"
        title={dict.order_title}
        badge={
          <Badge variant={getStatusBadgeVariant(order.status)}>
            {getLocalizedOrderStatusLabel(order, {
              status: dict.status,
              ticket_confirmed: dict.ticket_confirmed,
            })}
          </Badge>
        }>
        <div className={styles.orderNumber}>
          {order.order_number}
          {paymentDisplay && (
            <>
              <FaArrowRightLong />
              {paymentDisplay}
            </>
          )}
        </div>

        <div className={styles.infoGrid}>
          <div className={styles.infoColumn}>
            <div className={styles.infoItem}>
              <Text size="sm" variant="muted">
                {dict.col_name}
              </Text>
              {renderInlineTextField("customer_name", order.customer_name, canInlineEditGuest)}
            </div>
          </div>
          <div className={styles.infoColumn}>
            <div className={styles.infoItem}>
              <Text size="sm" variant="muted">
                {dict.col_ist_id}
              </Text>
              <Text size="md">{order.user_istid}</Text>
            </div>
          </div>
          <div className={styles.infoColumn}>
            <div className={styles.infoItem}>
              <Text size="sm" variant="muted">
                {dict.col_campus}
              </Text>
              <div className={styles.campusWrapper}>
                {canManage && !isCancelled ? (
                  <DropdownMenu align="start">
                    <DropdownMenu.Trigger>
                      <button
                        type="button"
                        className={styles.inlineEditable}
                        disabled={savingInline}>
                        {order.campus
                          ? order.campus.charAt(0).toUpperCase() + order.campus.slice(1)
                          : "-"}
                      </button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content align="start" mobileTitle={dict.col_campus}>
                      <DropdownMenu.Item onClick={() => void handleCampusChange("alameda")}>
                        Alameda
                      </DropdownMenu.Item>
                      <DropdownMenu.Item onClick={() => void handleCampusChange("taguspark")}>
                        Taguspark
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu>
                ) : (
                  <Text size="md">
                    {order.campus
                      ? order.campus.charAt(0).toUpperCase() + order.campus.slice(1)
                      : "-"}
                  </Text>
                )}
                {order.campus && getCampusSchedule(order.campus) && (
                  <div className={styles.infoBubbleWrapper}>
                    <button
                      type="button"
                      className={styles.infoBubble}
                      onClick={() => setShowScheduleModal(true)}
                      aria-label={dict.col_campus}>
                      <FaCalendarAlt />
                    </button>
                    <div className={styles.tooltip}>{dict.col_campus}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className={styles.infoColumnWide}>
            <div className={styles.infoItem}>
              <Text size="sm" variant="muted">
                {dict.col_email}
              </Text>
              {renderInlineTextField(
                "customer_email",
                order.customer_email,
                canInlineEditGuest,
                "email"
              )}
            </div>
          </div>
          <div className={styles.infoColumn}>
            <div className={styles.infoItem}>
              <Text size="sm" variant="muted">
                {dict.col_phone}
              </Text>
              {renderInlineTextField(
                "customer_phone",
                order.customer_phone,
                canInlineEditGuest,
                "tel"
              )}
            </div>
          </div>
          {(canManage || order.customer_nif) && (
            <div className={styles.infoColumn}>
              <div className={styles.infoItem}>
                <Text size="sm" variant="muted">
                  {dict.col_nif}
                </Text>
                {renderInlineTextField("nif", order.customer_nif, canManage && !isCancelled)}
              </div>
            </div>
          )}
          {order.payment_method &&
            !isCashPayment(order.payment_method) &&
            order.payment_reference?.trim() && (
              <div className={styles.infoColumn}>
                <div className={styles.infoItem}>
                  <Text size="sm" variant="muted">
                    {dict.payment_reference_label}
                  </Text>
                  <Text size="md">{order.payment_reference.trim()}</Text>
                </div>
              </div>
            )}
        </div>

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <Heading level={4}>{dict.items_title}</Heading>
          </div>
          <div className={styles.tableWrapper}>
            <DataTable
              data={itemRows}
              columns={itemColumns}
              getRowId={(row) => row.key}
              responsive="scroll"
              rowActions={showActionsColumn ? renderItemActions : undefined}
              actionsTitle={dict.col_actions}
            />
          </div>
          <div className={styles.totalRow}>
            {dict.total_label.replace("{amount}", order.total_amount.toFixed(2))}
          </div>
        </div>

        <div className={styles.section}>
          <details
            className={styles.notesDetails}
            onToggle={(e) => setNotesOpen((e.currentTarget as HTMLDetailsElement).open)}
            open={notesOpen}>
            <summary className={styles.notesSummary}>
              <span>{dict.notes_title}</span>
              <span className={styles.notesChevron}>
                {notesOpen ? <FiChevronUp /> : <FiChevronDown />}
              </span>
            </summary>

            <div className={styles.notesText}>
              {canManage && !isCancelled && editingNotes ? (
                <Textarea
                  className={styles.notesInput}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  onBlur={() => void handleSaveNotes()}
                  onKeyDown={handleNotesKeyDown}
                  disabled={savingInline}
                  rows={3}
                  autoFocus
                />
              ) : canManage && !isCancelled ? (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={handleStartEditNotes}
                  onKeyDown={handleNotesTriggerKeyDown}>
                  {order.notes ? order.notes : dict.add_notes}
                </div>
              ) : (
                <div>{order.notes ? order.notes : "-"}</div>
              )}
            </div>
          </details>
        </div>

        {canManage && (
          <div className={styles.auditSection}>
            <div className={styles.auditGrid}>
              <div className={styles.auditItem}>
                <LuClock size={14} className={styles.auditIcon} />
                <span>
                  {dict.created_by
                    .replace("{by}", order.created_by || "-")
                    .replace("{date}", new Date(order.created_at).toLocaleString())}
                </span>
              </div>
              {order.paid_at && (
                <div className={styles.auditItem}>
                  <LuCircleCheck size={14} className={styles.auditIcon} />
                  <span>
                    {dict.payment_verified_by
                      .replace("{by}", order.payment_checked_by || "-")
                      .replace("{date}", new Date(order.paid_at).toLocaleString())}
                  </span>
                </div>
              )}
              {order.delivered_at && (
                <div className={styles.auditItem}>
                  <LuTruck size={14} className={styles.auditIcon} />
                  <span>
                    {dict.delivered_by
                      .replace("{by}", order.delivered_by || "-")
                      .replace("{date}", new Date(order.delivered_at).toLocaleString())}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {canManage || canDelete ? (
          <div className={styles.modalFooter}>
            <div className={styles.footerLeft}>
              {canManage && Boolean(order.customer_email) && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setPendingConfirm({
                      title: dict.resend_email[emailKind],
                      message: dict.confirm_resend_email[emailKind],
                      onConfirm: handleResendEmail,
                    })
                  }
                  disabled={emailSending}>
                  <FiMail className={styles.btnIcon} />
                  {emailSending ? dict.saving : dict.resend_email[emailKind]}
                </Button>
              )}

              {canManage && !isCancelled && isPaidOrBeyond && hasEventHook && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setPendingConfirm({
                      title: dict.retry_registration,
                      message: dict.confirm_retry_registration,
                      onConfirm: handleRetryHook,
                    })
                  }
                  disabled={retryingHook}>
                  <FiRefreshCw className={styles.btnIcon} />
                  {retryingHook ? dict.saving : dict.retry_registration}
                </Button>
              )}
            </div>

            <div className={styles.footerRight}>
              {canCancel && (
                <Button
                  size="sm"
                  variant="outline"
                  color="danger"
                  onClick={() => confirmOrderStatus("cancelled")}>
                  {dict.cancel_order}
                </Button>
              )}

              {order.status === "pending"
                ? canSetPaid && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() =>
                        setPendingConfirm({
                          title: dict.pay_in_pos,
                          message: (
                            <>
                              {dict.confirm_pay_in_pos.split("{number}")[0]}
                              <strong>{order.order_number}</strong>
                              {dict.confirm_pay_in_pos.split("{number}")[1]}
                            </>
                          ),
                          onConfirm: handleRedirectToPos,
                        })
                      }>
                      {dict.pay_in_pos}
                    </Button>
                  )
                : canSetPaid && (
                    <Button size="sm" variant="primary" onClick={() => confirmOrderStatus("paid")}>
                      {paymentButtonLabel}
                    </Button>
                  )}

              {canSetReady && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => setDeadlineDialog({ mode: "ready-order", initialDate: "" })}>
                  {dict.mark_ready}
                </Button>
              )}

              {canSetDelivered && (
                <Button size="sm" variant="primary" onClick={() => confirmOrderStatus("delivered")}>
                  {dict.mark_delivered}
                </Button>
              )}
            </div>
          </div>
        ) : canDeliver && canSetDelivered ? (
          <div className={styles.modalFooter}>
            <div className={styles.footerRight}>
              <Button size="sm" variant="primary" onClick={() => confirmOrderStatus("delivered")}>
                {dict.mark_delivered}
              </Button>
            </div>
          </div>
        ) : (
          <>
            {order.status !== "cancelled" && (
              <div className={styles.progressContainer}>
                <ul className={styles.progressbar} style={progressBarStyle}>
                  {progressSteps.map((step, index) => {
                    const isStepActive = activeStepIndex >= index;
                    const isStepAlert = step === "ready" && isDeadlineAlert && isStepActive;

                    return (
                      <li
                        key={step}
                        className={`${styles.step0} ${isStepActive ? styles.active : ""} ${isStepAlert ? styles.stepAlert : ""}`}
                        id={`step${index + 1}`}>
                        <span className={styles.stepIcon}>
                          {isStepActive &&
                            (isStepAlert ? (
                              <FaExclamationTriangle size={14} />
                            ) : (
                              <FaCheck size={14} />
                            ))}
                        </span>
                        {getStepLabel(step)}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <div className={styles.footer}>
              {userCanCancel && (
                <Button
                  size="sm"
                  variant="outline"
                  color="danger"
                  onClick={() =>
                    setPendingConfirm({
                      title:
                        isTicket && order.total_amount === 0
                          ? dict.cancel_signup
                          : dict.cancel_order,
                      message: dict.confirm_cancel,
                      isDestructive: true,
                      onConfirm: handleUserCancel,
                    })
                  }>
                  {isTicket && order.total_amount === 0 ? dict.cancel_signup : dict.cancel_order}
                </Button>
              )}
            </div>
          </>
        )}
      </Modal>

      {pendingConfirm && (
        <ConfirmDialog
          open={!!pendingConfirm}
          title={pendingConfirm.title}
          message={pendingConfirm.message}
          confirmLabel={dict.confirm}
          cancelLabel={dict.back}
          isDestructive={pendingConfirm.isDestructive}
          onConfirm={async () => {
            const action = pendingConfirm.onConfirm;
            setPendingConfirm(null);
            await action();
          }}
          onCancel={() => setPendingConfirm(null)}
        />
      )}

      <CampusScheduleOverlay
        open={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        campus={order?.campus}
        dict={dict}
      />

      <InputDateDialog
        open={Boolean(deadlineDialog)}
        title={getDeadlineDialogTitle()}
        label={dict.pickup_deadline_label}
        hint={
          deadlineDialog?.mode === "edit-item"
            ? dict.edit_deadline_email_notice
            : dict.ready_email_notice
        }
        initialValue={deadlineDialog?.initialDate ?? ""}
        required
        confirmLabel={deadlineDialog?.mode === "edit-item" ? dict.confirm : dict.mark_ready}
        cancelLabel={dict.back}
        onConfirm={(dateValue) => void handleConfirmDeadlineDialog(dateValue)}
        onCancel={() => setDeadlineDialog(null)}
      />
    </>
  );
}
