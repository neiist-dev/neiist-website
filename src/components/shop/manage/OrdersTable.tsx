"use client";

import { useMemo, useRef, useState, useCallback, useTransition } from "react";
import styles from "@/styles/components/shop/manage/OrdersTable.module.css";
import { Order } from "@/types/shop/order";
import { OrderStatus, ORDER_STATUS_CONFIG } from "@/types/shop/orderStatus";
import { Product } from "@/types/shop/product";
import { useSearch } from "@/hooks/useSearch";
import {
  FiArchive,
  FiMail,
  FiClock,
  FiEye,
  FiPackage,
  FiTruck,
  FiXCircle,
  FiChevronDown,
  FiBarChart2,
} from "react-icons/fi";
import { TbFilter, TbTableExport } from "react-icons/tb";
import { getCompactProductsSummary, formatCampus } from "@/utils/shop/shopUtils";
import { getFirstAndLastName } from "@/utils/userUtils";
import {
  canTransitionOrderStatus,
  formatPickupDeadline,
  getCancelOrderNotice,
  getEarliestReadyPickupDeadline,
  getLocalizedOrderStatusLabel,
  getReadyItemsWithDeadline,
  isTicketOrder,
} from "@/utils/shop/orderStatusUtils";
import {
  buildCascadeFilterTree,
  matchesProductFilter,
  summarizeProductFilterTags,
} from "@/utils/shop/orderFilterUtils";
import { useRouter } from "next/navigation";
import {
  sendCustomOrderEmailAction,
  setOrderStatusAction,
  updateOrderItemsPickupDeadlineAction,
} from "@/actions/shop/orders";
import {
  Alert,
  DataTable,
  ColumnDef,
  TableFilterDate,
  TableFilterMultiSelect,
  TableFilterCascade,
  TableFiltersDrawer,
  TableToolbar,
  Badge,
  Button,
  SearchInput,
  DropdownMenu,
  ConfirmDialog,
  InputDateDialog,
  ColorfulText,
} from "@neiist/ui";
import { pt } from "date-fns/locale";
import EmailComposerModal from "@/components/general/EmailComposerModal";
import type { Dictionary } from "@/i18n/dictionaries";

function normalizeCampus(campus?: string): string {
  return campus ? campus.trim().toLowerCase() : "";
}

function displayCampus(campus: string): string {
  return campus
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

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

interface OrdersTableProps {
  orders: Order[];
  products: Product[];
  dict: Dictionary["orders_table"];
  orderDetailsDict: Dictionary["order_details"];
  basePath: string;
  isArchive?: boolean;
  canEdit?: boolean;
  canDeliver?: boolean;
  canDelete?: boolean;
  canExport?: boolean;
}

interface FilterState {
  dateRange: { start: Date | null; end: Date | null };
  products: string[];
  campuses: string[];
  statuses: string[];
}

export default function OrdersTable({
  orders,
  products,
  dict,
  orderDetailsDict,
  basePath,
  isArchive = false,
  canEdit = false,
  canDeliver = false,
  canDelete = false,
  canExport = false,
}: OrdersTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    dateRange: { start: null, end: null },
    products: [],
    campuses: [],
    statuses: [],
  });
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(() => new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [pendingStatusConfirm, setPendingStatusConfirm] = useState<{
    orderNumbers: string[];
    status: OrderStatus;
    isBulk: boolean;
  } | null>(null);
  const [deadlineDialog, setDeadlineDialog] = useState<{
    mode: "ready" | "edit";
    orderNumbers: string[];
    isBulk: boolean;
    initialDate: string;
  } | null>(null);

  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const [productsFilterOpen, setProductsFilterOpen] = useState(false);
  const [campusFilterOpen, setCampusFilterOpen] = useState(false);
  const [statusFilterOpen, setStatusFilterOpen] = useState(false);

  const dateFilterRef = useRef<HTMLButtonElement | null>(null);
  const productsFilterRef = useRef<HTMLButtonElement | null>(null);
  const campusFilterRef = useRef<HTMLButtonElement | null>(null);
  const statusFilterRef = useRef<HTMLButtonElement | null>(null);

  const {
    results: searchedOrders,
    query: searchQuery,
    setQuery: setSearchQuery,
  } = useSearch<Order>({
    data: orders || [],
    fields: [
      { field: "order_number", boost: 4 },
      { field: "user_istid", boost: 4 },
      { field: "customer_name", boost: 3 },
      { field: "customer_email", boost: 2 },
      "campus",
      "payment_reference",
      "itemsText",
    ],
    extractField: (order, field) => {
      if (field === "itemsText")
        return order.items?.map((i) => `${i.product_name} ${i.variant_label || ""}`).join(" ");

      return undefined;
    },
    returnAllWhenEmpty: true,
  });

  const cascadeFilterOptions = useMemo(
    () => buildCascadeFilterTree(orders, products),
    [orders, products]
  );

  const productFilterSummaries = useMemo(
    () => summarizeProductFilterTags(filters.products, cascadeFilterOptions),
    [filters.products, cascadeFilterOptions]
  );

  const availableStatuses = useMemo(() => {
    const statusSet = new Set<string>();
    orders.forEach((order) => statusSet.add(order.status));
    return [...statusSet]
      .filter((status) => ORDER_STATUS_CONFIG[status as keyof typeof ORDER_STATUS_CONFIG])
      .map((status) => status)
      .sort();
  }, [orders]);

  const uniqueCampuses = useMemo(() => {
    const map = new Map<string, string>();
    orders.forEach((order) => {
      const raw = order.campus || "";
      const key = normalizeCampus(raw);
      if (key) map.set(key, displayCampus(key));
    });
    return [...map.values()].sort();
  }, [orders]);

  const filtered = useMemo(() => {
    let list = searchedOrders;

    if (filters.statuses.length > 0)
      list = list.filter((order) => filters.statuses.includes(order.status));

    if (filters.products.length > 0)
      list = list.filter((order) => matchesProductFilter(order, filters.products));

    if (filters.campuses.length > 0) {
      const selectedNormalized = filters.campuses.map((campus) => campus.trim().toLowerCase());
      list = list.filter((order) =>
        selectedNormalized.includes(normalizeCampus(order.campus || ""))
      );
    }

    const { start, end } = filters.dateRange;
    if (start) list = list.filter((order) => new Date(order.created_at) >= new Date(start));

    if (end) list = list.filter((order) => new Date(order.created_at) <= new Date(end));

    return list;
  }, [searchedOrders, filters]);

  const handleClearAll = useCallback((): void => {
    setFilters({
      dateRange: { start: null, end: null },
      products: [],
      campuses: [],
      statuses: [],
    });
  }, []);

  const handleArchiveToggle = () => {
    startTransition(() => {
      const url = isArchive ? `${basePath}/orders` : `${basePath}/orders?archive=true`;
      router.push(url);
    });
  };

  const handleRowClick = useCallback(
    (orderId: number | string): void => {
      const archiveParam = isArchive ? "&archive=true" : "";
      router.push(
        `${basePath}/orders?orderId=${encodeURIComponent(String(orderId))}${archiveParam}`,
        { scroll: false }
      );
    },
    [isArchive, basePath, router]
  );

  const [emailModalOrders, setEmailModalOrders] = useState<Order[] | null>(null);

  function handleBulkStatusChange(status: OrderStatus): void {
    if (selectedOrders.size === 0) return;
    const orderNumbers = Array.from(selectedOrders);
    if (status === "ready") {
      setDeadlineDialog({ mode: "ready", orderNumbers, isBulk: true, initialDate: "" });
      return;
    }
    setPendingStatusConfirm({ orderNumbers, status, isBulk: true });
  }

  function handleSingleStatusChange(orderNumber: string, status: OrderStatus): void {
    if (status === "ready") {
      setDeadlineDialog({
        mode: "ready",
        orderNumbers: [orderNumber],
        isBulk: false,
        initialDate: "",
      });
      return;
    }
    setPendingStatusConfirm({ orderNumbers: [orderNumber], status, isBulk: false });
  }

  const handleOpenEditDeadline = useCallback(
    (orderNumbers: string[], isBulk: boolean): void => {
      const firstOrder = orders.find((order) => order.order_number === orderNumbers[0]);
      const initialDate = (firstOrder && getEarliestReadyPickupDeadline(firstOrder)) ?? "";
      setDeadlineDialog({ mode: "edit", orderNumbers, isBulk, initialDate });
    },
    [orders]
  );

  function handleOpenEmailModal(targetOrders: Order[]): void {
    if (targetOrders.length === 0) return;
    setEmailModalOrders(targetOrders);
  }

  function handleBulkEmail(): void {
    if (selectedOrders.size === 0) return;
    const list: Order[] = [];
    for (const id of selectedOrders) {
      const found =
        orders.find((order) => order.order_number === id) ||
        filtered.find((order) => order.order_number === id);
      if (found) list.push(found);
    }
    handleOpenEmailModal(list);
  }

  const renderOrderMenuItems = useCallback(
    (order: Order) => {
      const hasReadyItems = getReadyItemsWithDeadline(order).length > 0;
      return (
        <>
          <DropdownMenu.Item
            icon={<FiEye size={14} />}
            onClick={() => handleRowClick(order.order_number)}>
            {dict.view_details}
          </DropdownMenu.Item>
          {canEdit && (
            <DropdownMenu.Item
              icon={<FiMail size={14} />}
              onClick={() => handleOpenEmailModal([order])}>
              {dict.send_email}
            </DropdownMenu.Item>
          )}
          {canEdit && hasReadyItems && (
            <DropdownMenu.Item
              icon={<FiClock size={14} />}
              onClick={() => handleOpenEditDeadline([order.order_number], false)}>
              {dict.edit_pickup_deadline}
            </DropdownMenu.Item>
          )}
          {(canEdit || canDeliver) && <DropdownMenu.Divider />}
          {canEdit && order.status === "paid" && !isTicketOrder(order) && (
            <DropdownMenu.Item
              icon={<FiPackage size={14} />}
              onClick={() => handleSingleStatusChange(order.order_number, "ready")}>
              {dict.mark_ready}
            </DropdownMenu.Item>
          )}
          {(canDeliver || canEdit) && order.status === "ready" && !isTicketOrder(order) && (
            <DropdownMenu.Item
              icon={<FiTruck size={14} />}
              onClick={() => handleSingleStatusChange(order.order_number, "delivered")}>
              {dict.mark_delivered}
            </DropdownMenu.Item>
          )}
          {canTransitionOrderStatus(order.status, "cancelled") &&
            (order.status === "pending" ? canEdit || canDelete : canDelete) && (
              <>
                <DropdownMenu.Divider />
                <DropdownMenu.Item
                  icon={<FiXCircle size={14} />}
                  destructive
                  onClick={() => handleSingleStatusChange(order.order_number, "cancelled")}>
                  {dict.cancel_order}
                </DropdownMenu.Item>
              </>
            )}
        </>
      );
    },
    [dict, handleRowClick, canEdit, canDeliver, canDelete, handleOpenEditDeadline]
  );

  const selectedOrdersList = useMemo(
    () => orders.filter((o) => selectedOrders.has(o.order_number)),
    [orders, selectedOrders]
  );

  const allSelectedHaveReadyItems =
    selectedOrdersList.length > 0 &&
    selectedOrdersList.every((order) => getReadyItemsWithDeadline(order).length > 0);
  const canBulkMarkReady =
    selectedOrdersList.length > 0 &&
    selectedOrdersList.some((order) => order.status === "paid" && !isTicketOrder(order));

  const pendingConfirmOrders = useMemo(() => {
    if (!pendingStatusConfirm) return [];
    const targetSet = new Set(pendingStatusConfirm.orderNumbers);
    return orders.filter((order) => targetSet.has(order.order_number));
  }, [orders, pendingStatusConfirm]);

  const bulkRefundReminder =
    pendingStatusConfirm?.status === "cancelled"
      ? getCancelOrderNotice(pendingConfirmOrders, orderDetailsDict)
      : null;

  async function runOrderBatch(
    orderNumbers: string[],
    isBulk: boolean,
    worker: (_orderId: string) => Promise<{ emailFailed?: boolean; changed?: boolean } | void>,
    messages: { success: string; unchanged?: string; showProgress?: boolean }
  ): Promise<void> {
    setBulkLoading(true);
    const toastId =
      isBulk && messages.showProgress ? Alert.info(dict.status_update_bulk) : undefined;
    let failures = 0;
    let emailFailures = 0;
    let changedCount = 0;

    try {
      const concurrency = 5;
      for (let i = 0; i < orderNumbers.length; i += concurrency) {
        const batch = orderNumbers.slice(i, i + concurrency);
        await Promise.all(
          batch.map(async (orderId) => {
            try {
              const res = await worker(orderId);
              if (res?.changed !== false) changedCount++;
              if (res?.emailFailed) emailFailures++;
            } catch {
              failures++;
            }
          })
        );
      }

      if (isBulk) setSelectedOrders(new Set());
      router.refresh();
      if (toastId) Alert.dismiss(toastId);

      if (failures > 0) Alert.warning(dict.error_update_order);
      else if (changedCount === 0 && messages.unchanged) Alert.info(messages.unchanged);
      else if (emailFailures > 0) Alert.warning(dict.email_send_failed_warning);
      else Alert.success(messages.success);
    } finally {
      setBulkLoading(false);
    }
  }

  async function confirmDeadlineDialog(dateValue: string | null): Promise<void> {
    const dialog = deadlineDialog;
    setDeadlineDialog(null);
    if (!dialog || !dateValue || !dateValue.trim()) return;

    if (dialog.mode === "ready") {
      await runOrderBatch(
        dialog.orderNumbers,
        dialog.isBulk,
        async (orderId) => {
          const result = await setOrderStatusAction(orderId, "ready", {
            pickupDeadline: dateValue,
          });
          return { emailFailed: Boolean(result.emailFailed) };
        },
        { success: dict.status_update_success, showProgress: true }
      );
      return;
    }

    await runOrderBatch(
      dialog.orderNumbers,
      dialog.isBulk,
      async (orderId) => {
        const result = await updateOrderItemsPickupDeadlineAction({
          orderNumber: orderId,
          pickupDeadline: dateValue,
        });
        return {
          changed: result.updatedCount > 0,
          emailFailed: Boolean(result.emailFailed),
        };
      },
      { success: dict.pickup_deadline_updated, unchanged: dict.pickup_deadline_unchanged }
    );
  }

  const doStatusChange = async (orderNumbers: string[], status: OrderStatus, isBulk: boolean) => {
    await runOrderBatch(
      orderNumbers,
      isBulk,
      async (orderId) => {
        const result = await setOrderStatusAction(orderId, status);
        return {
          emailFailed: status === "delivered" && Boolean(result.emailFailed),
        };
      },
      { success: dict.status_update_success, showProgress: true }
    );
  };

  const [isExporting, setIsExporting] = useState(false);

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    try {
      const res = await fetch("/api/shop/orders/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumbers: filtered.map((o) => o.order_number),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg =
          err.error ||
          "Erro ao comunicar com a SumUp. O ficheiro Excel não foi gerado para evitar inconsistências financeiras.";
        Alert.error(msg);
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `encomendas_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      Alert.success("Ficheiro Excel exportado com sucesso!");
    } catch (error) {
      console.error("Export error:", error);
      Alert.error("Erro ao descarregar ficheiro Excel de encomendas");
    } finally {
      setIsExporting(false);
    }
  }, [filtered]);

  const emailModalData = useMemo(() => {
    if (!emailModalOrders || emailModalOrders.length === 0) return null;
    const withEmail = emailModalOrders.filter((order) => Boolean(order.customer_email));
    const missingCount = emailModalOrders.length - withEmail.length;
    const sample = withEmail[0] ?? emailModalOrders[0];
    const sampleStatus = getLocalizedOrderStatusLabel(sample, {
      status: dict.status,
      ticket_confirmed: dict.ticket_confirmed,
    });
    const sampleCampus = sample.campus ? formatCampus(sample.campus) : "Alameda";
    const sampleDeadline = formatPickupDeadline(getEarliestReadyPickupDeadline(sample)) ?? "-";
    return {
      title:
        emailModalOrders.length === 1
          ? `${dict.send_email}: ${emailModalOrders[0].order_number}`
          : `${dict.send_email} (${emailModalOrders.length})`,
      withEmailOrderNumbers: withEmail.map((order) => order.order_number),
      missingCount,
      sampleName: sample.customer_name || "Maria Silva",
      sampleOrderNumber: sample.order_number || "20261008480",
      sampleTotal: `${Number(sample.total_amount || 25).toFixed(2)}€`,
      sampleStatus,
      sampleCampus,
      sampleDeadline,
    };
  }, [emailModalOrders, dict]);

  const columns = useMemo<ColumnDef<Order>[]>(
    () => [
      {
        id: "order_number",
        header: dict.col_number,
        isCardHeader: true,
        dataLabel: dict.col_number,
        cell: (order) => (
          <span className={styles.orderNumberCell}>
            <strong>{order.order_number}</strong>
          </span>
        ),
      },
      {
        id: "date",
        header: dict.col_date,
        dataLabel: dict.col_date,
        hasFilter: true,
        onFilterClick: (_e, ref) => {
          dateFilterRef.current = ref.current;
          setDateFilterOpen((prev) => !prev);
        },
        cell: (order) => new Date(order.created_at).toLocaleDateString(),
      },
      {
        id: "customer_name",
        header: dict.col_name,
        dataLabel: dict.col_name,
        cell: (order) => getFirstAndLastName(order.customer_name),
      },
      {
        id: "campus",
        header: dict.col_campus,
        dataLabel: dict.col_campus,
        hasFilter: true,
        onFilterClick: (_e, ref) => {
          campusFilterRef.current = ref.current;
          setCampusFilterOpen((prev) => !prev);
        },
        cell: (order) => (order.campus ? displayCampus(normalizeCampus(order.campus)) : "-"),
      },
      {
        id: "customer_email",
        header: dict.col_email,
        dataLabel: dict.col_email,
        cell: (order) => (
          <a
            href={`mailto:${order.customer_email}`}
            className={styles.emailCell}
            onClick={(e) => e.stopPropagation()}>
            {order.customer_email}
          </a>
        ),
      },
      {
        id: "products",
        header: dict.col_products,
        dataLabel: dict.col_products,
        hasFilter: true,
        onFilterClick: (_e, ref) => {
          productsFilterRef.current = ref.current;
          setProductsFilterOpen((prev) => !prev);
        },
        cell: (order) => (
          <div className={styles.productsCell}>
            {getCompactProductsSummary(order.items).map((line) => (
              <div key={line} className={styles.productLine}>
                {line}
              </div>
            ))}
          </div>
        ),
      },
      {
        id: "total_amount",
        header: dict.col_total,
        dataLabel: dict.col_total,
        cell: (order) => `${order.total_amount.toFixed(2)}€`,
      },
      {
        id: "status",
        header: dict.col_status,
        dataLabel: dict.col_status,
        hasFilter: true,
        onFilterClick: (_e, ref) => {
          statusFilterRef.current = ref.current;
          setStatusFilterOpen((prev) => !prev);
        },
        cell: (order) => (
          <Badge variant={getStatusBadgeVariant(order.status)}>
            {getLocalizedOrderStatusLabel(order, {
              status: dict.status,
              ticket_confirmed: dict.ticket_confirmed,
            })}
          </Badge>
        ),
      },
    ],
    [dict]
  );

  return (
    <>
      <div className={styles.container}>
        <ColorfulText
          as="h1"
          className={styles.title}
          text={isArchive ? dict.archive_title : dict.title}
        />

        <div className={styles.controlsRow}>
          <div className={styles.searchContainer}>
            <SearchInput
              placeholder={dict.search_placeholder}
              value={searchQuery}
              onChange={setSearchQuery}
              action={
                <button
                  type="button"
                  className={styles.mobileFilterBtn}
                  onClick={() => setShowMobileFilters(true)}
                  title={dict.filters_title}
                  aria-label={dict.filters_title}>
                  <TbFilter size={18} />
                </button>
              }
            />
          </div>
          <div className={styles.rightControls}>
            {canExport && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push(`${basePath || ""}/orders/overview`)}>
                <FiBarChart2 />
                {dict.overview_link}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`${basePath || ""}/shop/pos`)}>
              Balcão POS
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`${basePath || ""}/shop/pos/live`)}>
              Balcão Rápido
            </Button>

            {canExport && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={isExporting}
                title={dict.export_button}
                aria-label={dict.export_button}>
                <TbTableExport size={16} />
                {dict.export_button}
              </Button>
            )}

            <Button
              variant={isArchive ? "primary" : "outline"}
              size="sm"
              onClick={handleArchiveToggle}
              disabled={isPending}>
              <FiArchive />
              {isArchive ? dict.view_active : dict.archive}
            </Button>
          </div>
        </div>

        <TableToolbar
          className={styles.toolbar}
          filters={{
            dateFilter: {
              ...filters.dateRange,
              locale: "pt-PT",
              fromPrefix: "Desde",
              untilPrefix: "Até",
              onRemove: () =>
                setFilters((p) => ({
                  ...p,
                  dateRange: { start: null, end: null },
                })),
            },
            filterGroups: [
              {
                id: "campuses",
                label: dict.filter_campus,
                values: filters.campuses,
              },
              {
                id: "statuses",
                label: dict.filter_status,
                values: filters.statuses,
                getDisplayValue: (s) => dict.status[s as OrderStatus] ?? s,
              },
            ],
            customTags: productFilterSummaries.map((item) => ({
              id: item.id,
              label: item.label,
              onRemove: () =>
                setFilters((p) => ({
                  ...p,
                  products: p.products.filter((id) => !item.leafIds.includes(id)),
                })),
            })),
            onRemoveValue: (groupId, value) => {
              setFilters((prev) => ({
                ...prev,
                [groupId]: (prev[groupId as keyof FilterState] as string[]).filter(
                  (x) => x !== value
                ),
              }));
            },
            onClearAll: handleClearAll,
            label: "Filtros",
            clearLabel: "Limpar filtros",
            collapsedLabel: (count) => `Filtros (${count})`,
          }}
          selection={{
            count: selectedOrders.size,
            label: `${selectedOrders.size !== 1 ? dict.order_plural : dict.order_singular} ${
              selectedOrders.size !== 1 ? dict.selected_plural : dict.selected_singular
            }`,
            onClear: () => setSelectedOrders(new Set()),
            clearLabel: "Limpar",
            actions: (
              <>
                {canEdit && (
                  <Button
                    size="sm"
                    variant="outline"
                    color="primary"
                    onClick={handleBulkEmail}
                    disabled={bulkLoading}
                    title={dict.send_email_selected}>
                    <FiMail /> {dict.send_email}
                  </Button>
                )}
                {canEdit && allSelectedHaveReadyItems && (
                  <Button
                    size="sm"
                    variant="outline"
                    color="primary"
                    onClick={() => handleOpenEditDeadline(Array.from(selectedOrders), true)}
                    disabled={bulkLoading}
                    title={dict.edit_pickup_deadline}>
                    <FiClock /> {dict.edit_pickup_deadline}
                  </Button>
                )}
                {(canEdit || canDeliver || canDelete) && (
                  <DropdownMenu align="end">
                    <DropdownMenu.Trigger>
                      <Button size="sm" variant="solid" color="primary" disabled={bulkLoading}>
                        {bulkLoading ? dict.processing : "Alterar Estado..."} <FiChevronDown />
                      </Button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content align="end" mobileTitle="Alterar Estado">
                      {canEdit && canBulkMarkReady && (
                        <DropdownMenu.Item
                          icon={<FiPackage size={14} />}
                          onClick={() => handleBulkStatusChange("ready")}>
                          {dict.mark_ready}
                        </DropdownMenu.Item>
                      )}
                      {(canDeliver || canEdit) && (
                        <DropdownMenu.Item
                          icon={<FiTruck size={14} />}
                          onClick={() => handleBulkStatusChange("delivered")}>
                          {dict.mark_delivered}
                        </DropdownMenu.Item>
                      )}
                      {selectedOrdersList.every((order) =>
                        canTransitionOrderStatus(order.status, "cancelled")
                      ) &&
                        (canDelete ||
                          (canEdit && selectedOrdersList.every((o) => o.status === "pending"))) && (
                          <>
                            {(canEdit || canDeliver) && <DropdownMenu.Divider />}
                            <DropdownMenu.Item
                              destructive
                              icon={<FiXCircle size={14} />}
                              onClick={() => handleBulkStatusChange("cancelled")}>
                              {dict.cancel_orders}
                            </DropdownMenu.Item>
                          </>
                        )}
                    </DropdownMenu.Content>
                  </DropdownMenu>
                )}
              </>
            ),
          }}
        />

        <InputDateDialog
          open={Boolean(deadlineDialog)}
          title={
            deadlineDialog?.mode === "ready"
              ? dict.ready_dialog_title
              : dict.edit_deadline_dialog_title
          }
          label={dict.pickup_deadline_label}
          hint={
            deadlineDialog?.mode === "ready"
              ? dict.ready_email_notice
              : dict.edit_deadline_email_notice
          }
          initialValue={deadlineDialog?.initialDate ?? ""}
          required
          confirmLabel={deadlineDialog?.mode === "ready" ? dict.mark_ready : dict.confirm}
          cancelLabel={dict.cancel}
          onConfirm={(val) => void confirmDeadlineDialog(val)}
          onCancel={() => setDeadlineDialog(null)}
        />

        <DataTable
          data={filtered}
          columns={columns}
          enableRowSelection={true}
          selectedRowIds={selectedOrders}
          onSelectionChange={setSelectedOrders}
          getRowId={(order) => order.order_number}
          onRowClick={(order) => handleRowClick(order.order_number)}
          rowActions={renderOrderMenuItems}
          actionsTitle={dict.actions_title}
          emptyMessage={isArchive ? dict.no_archived_orders : dict.no_orders}
          responsive="cards"
        />
      </div>

      <TableFilterDate
        isOpen={dateFilterOpen}
        onClose={() => setDateFilterOpen(false)}
        dateRange={filters.dateRange}
        onChange={(range) => setFilters((p) => ({ ...p, dateRange: range }))}
        buttonRef={dateFilterRef}
        titleLabel={dict.col_date}
        untilDateLabel="Até"
        rangeLabel="Intervalo"
        clearLabel="Limpar"
        applyLabel="Aplicar"
        drawerTitle={dict.col_date}
        locale={pt}
      />
      {productsFilterOpen && (
        <TableFilterCascade
          isOpen={productsFilterOpen}
          onClose={() => setProductsFilterOpen(false)}
          title={dict.filter_products}
          options={cascadeFilterOptions}
          selected={filters.products}
          onChange={(products) => setFilters((p) => ({ ...p, products }))}
          buttonRef={productsFilterRef}
        />
      )}
      <TableFilterMultiSelect
        isOpen={campusFilterOpen}
        onClose={() => setCampusFilterOpen(false)}
        options={uniqueCampuses}
        selected={filters.campuses}
        onChange={(campuses) => setFilters((p) => ({ ...p, campuses }))}
        buttonRef={campusFilterRef}
        title={dict.filter_campus}
        clearLabel="Limpar"
        applyLabel="Aplicar"
      />
      <TableFilterMultiSelect
        isOpen={statusFilterOpen}
        onClose={() => setStatusFilterOpen(false)}
        options={availableStatuses}
        selected={filters.statuses}
        onChange={(statuses) => setFilters((p) => ({ ...p, statuses }))}
        buttonRef={statusFilterRef}
        title={dict.filter_status}
        getLabel={(status) => dict.status[status as OrderStatus] ?? status}
        clearLabel="Limpar"
        applyLabel="Aplicar"
      />

      <TableFiltersDrawer
        isOpen={showMobileFilters}
        onClose={() => setShowMobileFilters(false)}
        title={dict.filters_title || "Filtros"}
        closeAriaLabel="Fechar filtros"
        dateRange={filters.dateRange}
        dateFilterTitle={dict.col_date}
        untilDateLabel="Até"
        rangeLabel="Intervalo"
        clearLabel="Limpar"
        applyLabel="Aplicar"
        locale={pt}
        categories={[
          {
            id: "products",
            title: dict.filter_products,
            cascadeOptions: cascadeFilterOptions,
            selected: filters.products,
          },
          {
            id: "campuses",
            title: dict.filter_campus,
            options: uniqueCampuses,
            selected: filters.campuses,
          },
          {
            id: "statuses",
            title: dict.filter_status,
            options: availableStatuses.map((s) => ({
              value: s,
              label: dict.status[s as OrderStatus] ?? s,
            })),
            selected: filters.statuses,
          },
        ]}
        onApply={({ dateRange, categories }) => {
          setFilters({
            dateRange,
            products: categories["products"] || [],
            campuses: categories["campuses"] || [],
            statuses: categories["statuses"] || [],
          });
          setShowMobileFilters(false);
        }}
      />

      {pendingStatusConfirm && (
        <ConfirmDialog
          open={true}
          message={`${dict.bulk_confirm_1} ${pendingStatusConfirm.orderNumbers.length} ${pendingStatusConfirm.orderNumbers.length !== 1 ? dict.order_plural : dict.order_singular} ${dict.bulk_confirm_3} ${dict.status[pendingStatusConfirm.status]}?${pendingStatusConfirm.status === "delivered" ? ` ${dict.delivered_email_notice}` : ""}${bulkRefundReminder ? ` ${bulkRefundReminder}` : ""}`}
          confirmLabel={dict.confirm}
          cancelLabel={dict.cancel}
          isDestructive={pendingStatusConfirm.status === "cancelled"}
          onConfirm={async () => {
            const target = pendingStatusConfirm;
            setPendingStatusConfirm(null);
            await doStatusChange(target.orderNumbers, target.status, target.isBulk);
          }}
          onCancel={() => setPendingStatusConfirm(null)}
        />
      )}

      {emailModalData && (
        <EmailComposerModal
          open={true}
          onClose={() => setEmailModalOrders(null)}
          title={emailModalData.title}
          recipientCount={emailModalData.withEmailOrderNumbers.length}
          missingEmailCount={emailModalData.missingCount}
          missingEmailWarning={
            emailModalData.missingCount > 0
              ? dict.email_composer_missing_warning.replace(
                  "{count}",
                  String(emailModalData.missingCount)
                )
              : undefined
          }
          submitLabel={dict.send_email}
          initialSubject="Atualização da tua encomenda NEIIST"
          initialBody={`Olá {{name}},\n\nRelativamente à tua encomenda **{{order_number}}** no valor de {{total}}...\n\nCom os melhores cumprimentos,\nNEIIST`}
          variables={[
            { key: "name", label: "Nome do Cliente", sampleValue: emailModalData.sampleName },
            {
              key: "order_number",
              label: "Número da Encomenda",
              sampleValue: emailModalData.sampleOrderNumber,
            },
            { key: "total", label: "Total da Encomenda", sampleValue: emailModalData.sampleTotal },
            { key: "status", label: dict.col_status, sampleValue: emailModalData.sampleStatus },
            { key: "campus", label: dict.col_campus, sampleValue: emailModalData.sampleCampus },
            {
              key: "pickup_deadline",
              label: dict.edit_pickup_deadline,
              sampleValue: emailModalData.sampleDeadline,
            },
          ]}
          sampleData={{
            name: emailModalData.sampleName,
            order_number: emailModalData.sampleOrderNumber,
            total: emailModalData.sampleTotal,
            status: emailModalData.sampleStatus,
            campus: emailModalData.sampleCampus,
            pickup_deadline: emailModalData.sampleDeadline,
          }}
          onSend={async ({ subject, body }) => {
            const result = await sendCustomOrderEmailAction({
              orderNumbers: emailModalData.withEmailOrderNumbers,
              subject,
              body,
            });
            if (result.failedCount > 0) Alert.warning(dict.email_send_failed_warning);
            else
              Alert.success(
                dict.email_composer_sent_success.replace("{count}", String(result.sentCount))
              );
          }}
        />
      )}
    </>
  );
}
