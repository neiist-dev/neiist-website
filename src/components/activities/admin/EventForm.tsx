"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  ColorfulText,
  DateInput,
  Field,
  HourInput,
  Input,
  Modal,
  PillSelector,
  Select,
  Stack,
  Text,
  Textarea,
  ToggleSwitch,
  Tooltip,
} from "@neiist/ui";
import { pt } from "date-fns/locale";
import { FaArrowLeft, FaLayerGroup, FaPlus, FaSave } from "react-icons/fa";
import { FiCheckSquare, FiClock, FiEdit3, FiHelpCircle } from "react-icons/fi";
import { saveActivityAction } from "@/actions/activities";
import { getEventIcon } from "@/components/activities/EventIcons";
import IconPicker from "@/components/activities/admin/IconPicker";
import SignupFieldsEditor from "@/components/activities/admin/SignupFieldsEditor";
import { BasicsSection } from "@/components/shop/manage/product-form/BasicsSection";
import { ImagesSection } from "@/components/shop/manage/product-form/ImagesSection";
import { StockSection } from "@/components/shop/manage/product-form/StockSection";
import { VariantsSection } from "@/components/shop/manage/product-form/VariantsSection";
import { useProductForm } from "@/hooks/shop/manage/product-form/useProductForm";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/components/activities/admin/EventForm.module.css";
import productStyles from "@/styles/components/shop/manage/ProductForm.module.css";
import { ActivityType, type Activity, type SignupField } from "@/types/events";
import type { Category } from "@/types/shop/category";
import { ProductType, type EventTicketProduct, type ProductChannel } from "@/types/shop/product";

function renderSelectedIcon(iconName: string, size = 22) {
  const Icon = getEventIcon(iconName);
  return <Icon size={size} />;
}

const pad = (n: number) => String(n).padStart(2, "0");

function formatIsoDateTime(date?: Date, timeStr?: string, endOfDay = false): string | undefined {
  if (!date) return undefined;
  const d = new Date(date);
  if (timeStr && timeStr.includes(":")) {
    const [h, m] = timeStr.split(":").map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
  } else if (endOfDay) {
    d.setHours(23, 59, 59, 999);
  } else {
    d.setHours(0, 0, 0, 0);
  }
  return d.toISOString();
}

interface EventFormProps {
  event?: Activity;
  ticketProduct?: EventTicketProduct;
  ticketProducts?: EventTicketProduct[];
  categories: Category[];
  initialWithTicket?: boolean;
  isEdit?: boolean;
  backHref?: string;
  onBackAction?: () => void;
  dict: Dictionary["activities_management"];
  iconDict: Dictionary["activities"]["details"]["icon_picker"];
  productFormDict: Dictionary["shop"]["product_form"];
  ticketDict: Dictionary["shop"]["ticket_form"];
}

export default function EventForm({
  event,
  ticketProduct,
  ticketProducts = ticketProduct ? [ticketProduct] : [],
  categories,
  initialWithTicket = false,
  isEdit = false,
  backHref = "/activities/manage",
  onBackAction,
  dict,
  iconDict,
  productFormDict,
  ticketDict,
}: EventFormProps) {
  const router = useRouter();

  const initStart = useMemo(
    () => (event?.start ? new Date(event.start) : new Date()),
    [event?.start]
  );
  const initEnd = useMemo(
    () => (event?.end ? new Date(event.end) : new Date(Date.now() + 2 * 3600000)),
    [event?.end]
  );
  const signupActivity = event && event.type !== ActivityType._MEETING ? event : null;
  const eventActivity = event?.type === ActivityType._EVENT ? event : null;

  const initDeadline = useMemo(
    () => (signupActivity?.signupDeadline ? new Date(signupActivity.signupDeadline) : undefined),
    [signupActivity?.signupDeadline]
  );

  const [title, setTitle] = useState(event?.title || "");
  const [description, setDescription] = useState(event?.description || "");
  const [type, setType] = useState<ActivityType>(event?.type ?? ActivityType._EVENT);
  const [location, setLocation] = useState(
    Array.isArray(event?.location) ? event.location.join(", ") : event?.location || ""
  );
  const [isPublic, setIsPublic] = useState(event?.public !== false);
  const [allDay, setAllDay] = useState(Boolean(event?.allDay));

  const [startDate, setStartDate] = useState<Date | undefined>(initStart);
  const [startTime, setStartTime] = useState<string>(
    () => `${pad(initStart.getHours())}:${pad(initStart.getMinutes())}`
  );
  const [endDate, setEndDate] = useState<Date | undefined>(initEnd);
  const [endTime, setEndTime] = useState<string>(
    () => `${pad(initEnd.getHours())}:${pad(initEnd.getMinutes())}`
  );

  const [signupEnabled, setSignupEnabled] = useState(Boolean(signupActivity?.signupEnabled));
  const [signupDeadlineDate, setSignupDeadlineDate] = useState<Date | undefined>(initDeadline);
  const [signupDeadlineTime, setSignupDeadlineTime] = useState<string>(() =>
    initDeadline ? `${pad(initDeadline.getHours())}:${pad(initDeadline.getMinutes())}` : "23:59"
  );

  const [customIcon, setCustomIcon] = useState(event?.customIcon || "");
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const [isQuestionsOpen, setIsQuestionsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [hasTicket, setHasTicket] = useState(Boolean(ticketProduct) || Boolean(initialWithTicket));
  const [signupFields, setSignupFields] = useState<SignupField[]>(
    () => eventActivity?.signupFields ?? []
  );

  const {
    form: ticketForm,
    updateForm: updateTicketForm,
    categoryOptions,
    handleCategoryCreate,
    productImages,
    setProductImages,
    variantDefinitions,
    setVariantDefinitions,
    variants,
    setVariants,
    groupImages,
    setGroupImages,
    hasVariants,
    totalVariantStock,
    allGlobalImages,
    prepareProductPayload,
  } = useProductForm({
    product: ticketProduct ?? {
      name: event?.title ?? "",
      description: event?.description ?? "",
      price: 0,
      product_type: ProductType._EVENT_TICKET,
      channels: ["web", "pos"],
      event_id: event?.id ?? "",
      event_hook: "default_signup",
      stock_type: "limited",
      stock_quantity: 0,
      active: true,
    },
    isEdit: Boolean(ticketProduct),
    backHref,
    categories,
    dict: productFormDict,
  });

  const isAoc = type === ActivityType._ADVENT_OF_CODE;
  const isEvent = type === ActivityType._EVENT;
  const hasPersistedTicket = ticketProducts.length > 0;
  const showTicketName = ticketProducts.length > 1 || (!ticketProduct && ticketProducts.length > 0);

  const switchTicket = (nextTicketId: string) => {
    if (!event?.id) return;
    const params = new URLSearchParams();
    params.set("ticketId", nextTicketId);
    if (backHref && backHref !== "/activities/manage") params.set("returnTo", backHref);

    router.replace(`/activities/manage/${event.id}/edit?${params.toString()}`, {
      scroll: false,
    });
  };

  const handleToggleHasTicket = (next: boolean) => {
    if (hasPersistedTicket && !next) return;
    setHasTicket(next);
    if (next && !ticketProduct && !ticketForm.name.trim() && title.trim()) {
      updateTicketForm({
        name: title.trim(),
        description: description.trim(),
      });
    }
  };

  const handleOpenQuestionsModal = () => {
    if (signupFields.length === 0)
      setSignupFields([{ id: `q_${Date.now()}`, label: "", type: "text", required: false }]);

    setIsQuestionsOpen(true);
  };

  const handleCloseQuestionsModal = () => {
    setSignupFields((prev) => prev.filter((question) => question.label.trim().length > 0));
    setIsQuestionsOpen(false);
  };

  const handleToggleChannel = (channel: ProductChannel, checked: boolean) => {
    const remaining = ticketForm.channels.filter((item) => item !== channel);
    const nextChannels = checked ? [...remaining, channel] : remaining;
    updateTicketForm({
      channels: nextChannels.length > 0 ? nextChannels : [channel],
    });
  };

  const handleSelectIcon = (iconName: string) => {
    setCustomIcon(iconName);
    setIsIconPickerOpen(false);
  };

  const submitLabel = isSubmitting ? dict.form.saving : isEdit ? dict.form.save : dict.create_event;

  const ticketSelectorOptions = [
    ...ticketProducts.map((ticket) => ({
      id: String(ticket.id),
      label: ticket.name,
    })),
    ...(!ticketProduct ? [{ id: "new", label: ticketDict.new_ticket }] : []),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      Alert.error(dict.form.title_label);
      return;
    }

    if (!startDate) {
      Alert.error(dict.form.start_label);
      return;
    }

    const isoStart = allDay
      ? formatIsoDateTime(startDate)
      : formatIsoDateTime(startDate, startTime);
    const isoEnd = allDay
      ? formatIsoDateTime(endDate || startDate, undefined, true)
      : formatIsoDateTime(endDate || startDate, endTime);
    const isoDeadline = signupDeadlineDate
      ? formatIsoDateTime(signupDeadlineDate, signupDeadlineTime)
      : null;

    setIsSubmitting(true);
    const alertId = Alert.loading(dict.form.saving);

    try {
      let ticketPayload: {
        productId?: number;
        product: NonNullable<Awaited<ReturnType<typeof prepareProductPayload>>>;
      } | null = null;
      if (isEvent && hasTicket) {
        const prepared = await prepareProductPayload({
          name: showTicketName ? ticketForm.name.trim() || title.trim() : title.trim(),
          description: description.trim(),
        });
        if (!prepared) {
          Alert.dismiss(alertId);
          setIsSubmitting(false);
          return;
        }
        ticketPayload = {
          productId: ticketProduct?.id,
          product: prepared,
        };
      }

      await saveActivityAction({
        eventId: isEdit && event?.id ? event.id : undefined,
        title: title.trim(),
        description,
        type,
        location: location
          .split(",")
          .map((segment) => segment.trim())
          .filter(Boolean),
        start: isoStart,
        end: isoEnd,
        allDay,
        public: isPublic,
        ...(isAoc
          ? {
              signupEnabled,
              signupDeadline: signupEnabled ? isoDeadline : null,
            }
          : {}),
        ...(isEvent
          ? {
              signupFields: hasTicket && signupFields.length > 0 ? signupFields : null,
              ticket: ticketPayload,
            }
          : {}),
        customIcon: customIcon || null,
      });

      Alert.success(dict.form.save);
      if (onBackAction) {
        onBackAction();
      } else {
        router.push(backHref);
        router.refresh();
      }
    } catch (err) {
      Alert.error(err instanceof Error ? err.message : "Erro ao guardar evento");
    } finally {
      Alert.dismiss(alertId);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={productStyles.container}>
      <header className={productStyles.header}>
        <Button
          type="button"
          variant="ghost"
          color="neutral"
          className={productStyles.headerBack}
          onClick={onBackAction ?? (() => router.push(backHref))}>
          <FaArrowLeft /> {dict.form.back}
        </Button>
        <ColorfulText
          as="h2"
          className={productStyles.title}
          text={isEdit ? dict.edit_event : dict.create_event}
          chunk={true}
        />
        <Button
          type="submit"
          variant="solid"
          color="primary"
          className={productStyles.headerSave}
          disabled={!title.trim() || isSubmitting}
          loading={isSubmitting}>
          {isEdit ? <FaSave /> : <FaPlus />}
          {submitLabel}
        </Button>
      </header>

      <div className={productStyles.grid}>
        <div className={styles.col}>
          <div className={styles.sectionTitleRow}>
            <div className={productStyles.sectionTitle}>
              {customIcon ? (
                <button
                  type="button"
                  className={styles.customIconTrigger}
                  onClick={() => setIsIconPickerOpen(true)}
                  title={dict.form.change_icon_label}
                  aria-label={dict.form.change_icon_label}>
                  {renderSelectedIcon(customIcon, 22)}
                </button>
              ) : (
                <FiEdit3 className={productStyles.sectionTitleIcon} />
              )}
              <span>{dict.form.section_general}</span>
            </div>

            {customIcon ? (
              <Button
                type="button"
                variant="ghost"
                color="danger"
                size="sm"
                onClick={() => setCustomIcon("")}
                title={dict.form.remove_icon}>
                {dict.form.remove_icon}
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                color="primary"
                size="sm"
                onClick={() => setIsIconPickerOpen(true)}
                title={dict.form.add_icon}>
                <FaPlus size={10} />
                {dict.form.add_icon}
              </Button>
            )}
          </div>

          <Field label={dict.form.title_label} required>
            <Input
              id="title"
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              requiredMessage={dict.form.field_required}
              placeholder={dict.form.title_placeholder}
            />
          </Field>

          <Field label={dict.form.desc_label}>
            <Textarea
              id="description"
              name="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={dict.form.desc_placeholder}
              rows={3}
            />
          </Field>

          {!hasPersistedTicket && (
            <Field label={dict.form.type_label}>
              <Select
                value={type}
                onChange={(val) => setType(val as ActivityType)}
                options={Object.values(ActivityType).map((t) => ({
                  label: dict.types[t],
                  value: t,
                }))}
              />
            </Field>
          )}

          <Field label={dict.form.location_label}>
            <Input
              id="location"
              name="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={dict.form.location_placeholder}
            />
          </Field>

          <div className={styles.toggleRow} onClick={() => setIsPublic(!isPublic)}>
            <ToggleSwitch
              checked={isPublic}
              onChange={setIsPublic}
              aria-label={dict.form.public_label}
            />
            <span className={styles.toggleLabel}>{dict.form.public_label}</span>
          </div>
        </div>

        <div className={styles.col}>
          <div className={productStyles.sectionTitle}>
            <FiClock className={productStyles.sectionTitleIcon} />
            <span>{dict.form.section_period}</span>
          </div>

          <div className={styles.dateGroup}>
            <div className={styles.toggleRow} onClick={() => setAllDay(!allDay)}>
              <ToggleSwitch
                checked={allDay}
                onChange={setAllDay}
                aria-label={dict.form.all_day_label}
              />
              <span className={styles.toggleLabel}>{dict.form.all_day_label}</span>
            </div>

            <Field label={dict.form.start_label} required>
              {allDay ? (
                <DateInput
                  value={startDate}
                  onChange={setStartDate}
                  placeholder="dd/mm/aaaa"
                  mobileDrawerTitle={dict.form.start_label}
                  locale={pt}
                />
              ) : (
                <div className={styles.dateTimeRow}>
                  <DateInput
                    value={startDate}
                    onChange={setStartDate}
                    placeholder="dd/mm/aaaa"
                    mobileDrawerTitle={dict.form.start_label}
                    locale={pt}
                  />
                  <HourInput
                    value={startTime}
                    onChange={setStartTime}
                    format="24h"
                    placeholder="HH:mm"
                  />
                </div>
              )}
            </Field>

            <Field label={dict.form.end_label} required>
              {allDay ? (
                <DateInput
                  value={endDate}
                  onChange={setEndDate}
                  placeholder="dd/mm/aaaa"
                  mobileDrawerTitle={dict.form.end_label}
                  locale={pt}
                />
              ) : (
                <div className={styles.dateTimeRow}>
                  <DateInput
                    value={endDate}
                    onChange={setEndDate}
                    placeholder="dd/mm/aaaa"
                    mobileDrawerTitle={dict.form.end_label}
                    locale={pt}
                  />
                  <HourInput
                    value={endTime}
                    onChange={setEndTime}
                    format="24h"
                    placeholder="HH:mm"
                  />
                </div>
              )}
            </Field>
          </div>

          {isEvent && hasTicket && (
            <>
              <div className={productStyles.sectionTitle}>
                <FiHelpCircle className={productStyles.sectionTitleIcon} />
                <span>{dict.form.signup_fields_title}</span>
              </div>
              <Card variant="flat">
                <Card.Body>
                  <Stack direction="row" align="center" justify="between" gap="sm" wrap>
                    {signupFields.length === 0 ? (
                      <Text size="sm" variant="muted">
                        {dict.form.no_questions_hint}
                      </Text>
                    ) : (
                      <Stack direction="row" align="center" gap="sm" wrap>
                        {signupFields.slice(0, 3).map((question) => (
                          <Badge key={question.id} variant="outline" size="sm">
                            {question.label || dict.form.field_label}
                            {question.required ? " *" : ""}
                          </Badge>
                        ))}
                        {signupFields.length > 3 && (
                          <Badge variant="outline" size="sm">
                            +{signupFields.length - 3}
                          </Badge>
                        )}
                      </Stack>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      color="primary"
                      size="sm"
                      onClick={handleOpenQuestionsModal}>
                      {signupFields.length > 0 ? (
                        <>
                          <FiEdit3 size={14} /> {dict.form.manage_questions} ({signupFields.length})
                        </>
                      ) : (
                        dict.form.add_field
                      )}
                    </Button>
                  </Stack>
                </Card.Body>
              </Card>
            </>
          )}

          {isEvent && !hasTicket && (
            <>
              <div className={productStyles.sectionTitle}>
                <FiCheckSquare className={productStyles.sectionTitleIcon} />
                <span>{dict.form.section_signups}</span>
              </div>

              <div className={styles.toggleRow} onClick={() => handleToggleHasTicket(!hasTicket)}>
                <ToggleSwitch
                  checked={hasTicket}
                  onChange={handleToggleHasTicket}
                  aria-label={ticketDict.enable_ticket_label}
                />
                <span className={styles.toggleLabel}>{ticketDict.enable_ticket_label}</span>
              </div>
            </>
          )}

          {isAoc && (
            <>
              <div className={productStyles.sectionTitle}>
                <FiCheckSquare className={productStyles.sectionTitleIcon} />
                <span>{dict.form.section_signups}</span>
              </div>

              <div className={styles.toggleRow} onClick={() => setSignupEnabled(!signupEnabled)}>
                <ToggleSwitch
                  checked={signupEnabled}
                  onChange={setSignupEnabled}
                  aria-label={dict.form.signup_enabled_label}
                />
                <span className={styles.toggleLabel}>{dict.form.signup_enabled_label}</span>
              </div>

              {signupEnabled && (
                <Field label={dict.form.signup_deadline_label}>
                  <div className={styles.dateTimeRow}>
                    <DateInput
                      value={signupDeadlineDate}
                      onChange={setSignupDeadlineDate}
                      placeholder="dd/mm/aaaa"
                      mobileDrawerTitle={dict.form.signup_deadline_label}
                      locale={pt}
                    />
                    <HourInput
                      value={signupDeadlineTime}
                      onChange={setSignupDeadlineTime}
                      format="24h"
                      placeholder="HH:mm"
                    />
                  </div>
                </Field>
              )}
            </>
          )}
        </div>
      </div>

      {isEvent && hasTicket && (
        <section className={styles.ticketBand}>
          <div className={styles.ticketBandHeader}>
            <div className={productStyles.sectionTitle}>
              <FiCheckSquare className={productStyles.sectionTitleIcon} />
              <span>{dict.form.section_signups}</span>
            </div>

            {isEdit && event?.id && ticketProducts.length > 0 ? (
              <div className={styles.ticketTabsRow}>
                {ticketSelectorOptions.length > 1 && (
                  <PillSelector
                    size="sm"
                    value={ticketProduct ? String(ticketProduct.id) : "new"}
                    onChange={switchTicket}
                    options={ticketSelectorOptions}
                  />
                )}
                {ticketProduct && (
                  <Tooltip content={ticketDict.add_ticket_tooltip}>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      color="primary"
                      onClick={() => switchTicket("new")}>
                      <FaPlus size={10} /> {ticketDict.add_ticket}
                    </Button>
                  </Tooltip>
                )}
              </div>
            ) : (
              !hasPersistedTicket && (
                <div className={styles.toggleRow} onClick={() => handleToggleHasTicket(!hasTicket)}>
                  <ToggleSwitch
                    checked={hasTicket}
                    onChange={handleToggleHasTicket}
                    aria-label={ticketDict.enable_ticket_label}
                  />
                  <span className={styles.toggleLabel}>{ticketDict.enable_ticket_label}</span>
                </div>
              )
            )}
          </div>

          <div className={styles.ticketGrid}>
            <div className={styles.col}>
              <div
                className={styles.toggleRow}
                onClick={() => updateTicketForm({ active: !ticketForm.active })}>
                <ToggleSwitch
                  checked={ticketForm.active}
                  onChange={(active) => updateTicketForm({ active })}
                  aria-label={ticketDict.sales_active_label}
                />
                <span className={styles.toggleLabel}>{ticketDict.sales_active_label}</span>
              </div>

              <BasicsSection
                name={ticketForm.name}
                description={ticketForm.description}
                category={ticketForm.category}
                price={ticketForm.price}
                unitCost={ticketForm.unit_cost}
                categoryOptions={categoryOptions}
                hideName={!showTicketName}
                hideDescription
                onUpdate={updateTicketForm}
                onCategoryCreate={handleCategoryCreate}
                dict={productFormDict}
              />

              <div className={productStyles.stackBlock}>
                <div className={productStyles.sectionTitle}>
                  <FaLayerGroup /> {ticketDict.channels_section}
                </div>

                <Field label={ticketDict.channels_label}>
                  <div className={productStyles.channelRow}>
                    <Checkbox
                      label={ticketDict.channel_web}
                      checked={ticketForm.channels.includes("web")}
                      onChange={(e) => handleToggleChannel("web", e.target.checked)}
                    />
                    <Checkbox
                      label={ticketDict.channel_pos}
                      checked={ticketForm.channels.includes("pos")}
                      onChange={(e) => handleToggleChannel("pos", e.target.checked)}
                    />
                  </div>
                </Field>
              </div>

              <StockSection
                stockType={ticketForm.stock_type}
                stockQuantity={ticketForm.stock_quantity}
                orderStart={ticketForm.order_start}
                orderDeadline={ticketForm.order_deadline}
                hasVariants={hasVariants}
                totalVariantStock={totalVariantStock}
                productType={ProductType._EVENT_TICKET}
                channels={ticketForm.channels}
                uploading={isSubmitting}
                onUpdate={updateTicketForm}
                dict={productFormDict}
              />
            </div>

            <div className={styles.col}>
              <VariantsSection
                variantDefinitions={variantDefinitions}
                setVariantDefinitions={setVariantDefinitions}
                variants={variants}
                setVariants={setVariants}
                groupImages={groupImages}
                setGroupImages={setGroupImages}
                hasVariants={hasVariants}
                basePrice={ticketForm.price}
                stockType={ticketForm.stock_type}
                dict={productFormDict}
              />

              <ImagesSection
                productImages={productImages}
                setProductImages={setProductImages}
                allGlobalImages={allGlobalImages}
                dict={productFormDict}
              />
            </div>
          </div>
        </section>
      )}

      <Modal
        open={isQuestionsOpen}
        onClose={handleCloseQuestionsModal}
        title={dict.form.signup_fields_title}
        size="lg">
        <SignupFieldsEditor
          fields={signupFields}
          onChange={setSignupFields}
          dict={dict.form}
          hideTitle
        />
      </Modal>

      {isIconPickerOpen && (
        <IconPicker
          value={customIcon || null}
          onChange={handleSelectIcon}
          onClose={() => setIsIconPickerOpen(false)}
          dict={iconDict}
        />
      )}
    </form>
  );
}
