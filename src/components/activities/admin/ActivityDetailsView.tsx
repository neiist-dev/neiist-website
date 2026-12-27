"use client";

import { useMemo, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  DataTable,
  ColumnDef,
  Badge,
  Button,
  Modal,
  SearchInput,
  EmptyState,
  TableToolbar,
  DropdownMenu,
  ColorfulText,
} from "@neiist/ui";
import MemberAvatar from "@/components/layout/MemberAvatar";
import { FaArrowLeft } from "react-icons/fa";
import {
  FiMail,
  FiClock,
  FiMapPin,
  FiCheckCircle,
  FiXCircle,
  FiFileText,
  FiGlobe,
  FiLock,
  FiTag,
  FiCopy,
} from "react-icons/fi";
import { LuQrCode, LuPencil } from "react-icons/lu";
import { TbTableExport } from "react-icons/tb";
import { useSearch } from "@/hooks/useSearch";
import { formatEventDateTime } from "@/utils/calendarUtils";
import { getEventIcon } from "@/components/activities/EventIcons";
import EmailComposerModal from "@/components/general/EmailComposerModal";
import { sendEventParticipantsEmailAction } from "@/actions/activities";
import { ActivityType, type Activity, type Ticket } from "@/types/events";
import type { Dictionary } from "@/i18n/dictionaries";
import { resolveFormResponses } from "@/utils/calendarUtils";
import styles from "@/styles/components/activities/admin/ActivityDetailsView.module.css";

function renderEventIcon(iconName?: string) {
  const IconComponent = getEventIcon(iconName);
  return <IconComponent size={24} />;
}

interface ActivityDetailsViewProps {
  event: Activity;
  roster: Ticket[];
  dict: Dictionary["activities_management"];
  locale?: string;
}

export default function ActivityDetailsView({
  event,
  roster,
  dict,
  locale = "pt",
}: ActivityDetailsViewProps) {
  const router = useRouter();
  const details = dict.details;
  const roasterModal = dict.roster_modal;

  const [currentRoster, setCurrentRoster] = useState<Ticket[]>(roster);

  useEffect(() => {
    setCurrentRoster(roster);
  }, [roster]);

  const [selectedISTids, setSelectedISTids] = useState<Set<string>>(() => new Set());
  const [emailTargetISTids, setEmailTargetISTids] = useState<string[] | "all" | null>(null);
  const [responsesModalItem, setResponsesModalItem] = useState<Ticket | null>(null);

  const emailTargetAttendees = useMemo(() => {
    if (!emailTargetISTids) return null;
    return emailTargetISTids === "all"
      ? currentRoster
      : currentRoster.filter((roaster) => emailTargetISTids.includes(roaster.istid));
  }, [emailTargetISTids, currentRoster]);

  const dateTime = useMemo(() => formatEventDateTime(event), [event]);

  const {
    results: filteredAttendees,
    query: searchQuery,
    setQuery: setSearchQuery,
  } = useSearch<Ticket>({
    data: currentRoster,
    fields: ["name", "istid", "email", "ticket_code"],
    returnAllWhenEmpty: true,
  });

  const checkedInCount = useMemo(
    () => currentRoster.filter((r) => Boolean(r.checked_in_at)).length,
    [currentRoster]
  );

  const signupActivity = event.type !== ActivityType._MEETING ? event : null;
  const eventActivity = event.type === ActivityType._EVENT ? event : null;
  const maxAttendeesVal = signupActivity?.maxAttendees ?? null;

  const handleToggleCheckin = useCallback(
    async (attendee: Ticket) => {
      if (!attendee.ticket_code) {
        Alert.error(details.checkin_error);
        return;
      }
      const isCheckedIn = Boolean(attendee.checked_in_at);
      const targetCheckin = !isCheckedIn;
      try {
        const res = await fetch(`/api/calendar/activities/${event.id}/checkin`, {
          method: targetCheckin ? "POST" : "DELETE",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            ticketCodeOrIstid: attendee.ticket_code,
          }),
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || details.checkin_error);
        }
        const data = await res.json();
        const checkedInAt = targetCheckin
          ? data.result?.checked_in_at
            ? new Date(data.result.checked_in_at)
            : new Date()
          : null;

        setCurrentRoster((prev) =>
          prev.map((item) =>
            item.istid === attendee.istid ? { ...item, checked_in_at: checkedInAt } : item
          )
        );
        Alert.success(
          targetCheckin
            ? details.checkin_success.replace("{name}", attendee.name)
            : details.undo_checkin_success.replace("{name}", attendee.name)
        );
      } catch (err: unknown) {
        Alert.error(err instanceof Error ? err.message : details.checkin_error);
      }
    },
    [event.id, details]
  );

  const copyToClipboard = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        Alert.success(details.copied_success.replace("{label}", label));
      } catch {
        Alert.error(details.copied_error.replace("{label}", label.toLowerCase()));
      }
    },
    [details]
  );

  const [isExporting, setIsExporting] = useState(false);

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const res = await fetch(`/api/calendar/activities/${event.id}/export?locale=${locale}`);
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `inscritos_${event.id}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      Alert.success(details.export_success);
    } catch (err) {
      console.error("Export error:", err);
      Alert.error(details.export_error);
    } finally {
      setIsExporting(false);
    }
  };

  const renderAttendeeMenuItems = useCallback(
    (attendee: Ticket) => {
      const isCheckedIn = Boolean(attendee.checked_in_at);
      return (
        <>
          <DropdownMenu.Item
            icon={<FiMail size={14} />}
            onClick={() => setEmailTargetISTids([attendee.istid])}>
            {details.send_email}
          </DropdownMenu.Item>
          <DropdownMenu.Item
            icon={isCheckedIn ? <FiXCircle size={14} /> : <FiCheckCircle size={14} />}
            onClick={() => handleToggleCheckin(attendee)}>
            {isCheckedIn ? details.undo_checkin : details.checkin}
          </DropdownMenu.Item>
          {attendee.form_responses && Object.keys(attendee.form_responses).length > 0 && (
            <DropdownMenu.Item
              icon={<FiFileText size={14} />}
              onClick={() => setResponsesModalItem(attendee)}>
              {details.view_responses}
            </DropdownMenu.Item>
          )}
          {(attendee.ticket_code || attendee.email) && <DropdownMenu.Divider />}
          {attendee.ticket_code && (
            <DropdownMenu.Item
              icon={<FiCopy size={14} />}
              onClick={() => copyToClipboard(attendee.ticket_code, details.ticket_code)}>
              {details.copy_ticket}
            </DropdownMenu.Item>
          )}
          {attendee.email && (
            <DropdownMenu.Item
              icon={<FiCopy size={14} />}
              onClick={() => copyToClipboard(attendee.email || "", details.email)}>
              {details.copy_email}
            </DropdownMenu.Item>
          )}
        </>
      );
    },
    [handleToggleCheckin, copyToClipboard, details]
  );

  const columns = useMemo<ColumnDef<Ticket>[]>(
    () => [
      {
        id: "name",
        header: roasterModal.col_name,
        dataLabel: roasterModal.col_name,
        isCardHeader: true,
        cell: (row) => (
          <div className={styles.attendeeCell}>
            <MemberAvatar name={row.name} photo={row.photo} size="sm" />
            <div className={styles.attendeeInfo}>
              <span className={styles.attendeeName}>{row.name}</span>
              <span className={styles.attendeeEmail}>{row.email}</span>
            </div>
          </div>
        ),
      },
      {
        id: "istid",
        header: roasterModal.col_istid,
        dataLabel: roasterModal.col_istid,
        cell: (row) => row.istid,
      },
      {
        id: "ticket_code",
        header: roasterModal.col_ticket,
        dataLabel: roasterModal.col_ticket,
        cell: (row) => row.ticket_code || "—",
      },
      {
        id: "variant_label",
        header: roasterModal.col_variant,
        dataLabel: roasterModal.col_variant,
        cell: (row) => row.variant_label || "—",
      },
      {
        id: "checked_in",
        header: roasterModal.col_checkin,
        dataLabel: roasterModal.col_checkin,
        cell: (row) =>
          row.checked_in_at ? (
            <Badge variant="primary">
              <FiCheckCircle size={12} /> {roasterModal.checked_in}
            </Badge>
          ) : (
            <Badge variant="outline">
              <FiXCircle size={12} /> {roasterModal.not_checked_in}
            </Badge>
          ),
      },
      {
        id: "responses",
        header: roasterModal.col_responses,
        dataLabel: roasterModal.col_responses,
        cell: (row) => {
          const hasResponses = row.form_responses && Object.keys(row.form_responses).length > 0;
          if (!hasResponses) return "—";
          return (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setResponsesModalItem(row);
              }}>
              <FiFileText size={14} /> {details.view_responses}
            </Button>
          );
        },
      },
    ],
    [roasterModal, details]
  );

  return (
    <div className={styles.container}>
      <Button
        type="button"
        variant="ghost"
        color="neutral"
        className={styles.backBtn}
        onClick={() => router.push(`/${locale}/activities/manage`)}>
        <FaArrowLeft /> {details.back_to_events}
      </Button>

      <header className={styles.header}>
        <div className={styles.titleArea}>
          <div className={styles.titleRow}>
            <span className={styles.eventIcon}>
              {renderEventIcon(event.customIcon ?? undefined)}
            </span>
            <ColorfulText as="h1" text={event.title} className={styles.title} />
            {signupActivity?.signupEnabled ? (
              <Badge variant="primary">{details.signups_open}</Badge>
            ) : (
              <Badge variant="outline">{details.signups_closed}</Badge>
            )}
          </div>

          <div className={styles.metaRow}>
            {dateTime.startDate !== "TBD" && (
              <span className={styles.metaItem}>
                <FiClock size={14} />
                {dateTime.startDate}{" "}
                {dateTime.isAllDay
                  ? details.all_day
                  : details.at_time.replace("{time}", dateTime.startTime)}
              </span>
            )}
            {Array.isArray(event.location) && event.location.length > 0 && (
              <span className={styles.metaItem}>
                <FiMapPin size={14} />
                {event.location.join(", ")}
              </span>
            )}
            <span className={styles.metaItem}>
              {event.public ? <FiGlobe size={14} /> : <FiLock size={14} />}
              {event.public ? details.public : details.unlisted}
            </span>
            {event.type && (
              <span className={styles.metaItem}>
                <FiTag size={14} />
                {event.type}
              </span>
            )}
          </div>
        </div>

        <div className={styles.actionsToolbar}>
          <Button
            type="button"
            variant="solid"
            color="primary"
            size="sm"
            onClick={() => router.push(`/${locale}/activities/${event.id}/checkin`)}>
            <LuQrCode size={14} /> {details.open_scanner}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push(`/${locale}/activities/manage/${event.id}/edit`)}>
            <LuPencil size={14} /> {details.edit}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEmailTargetISTids("all")}
            disabled={currentRoster.length === 0}>
            <FiMail size={14} /> {details.send_email}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
            loading={isExporting}
            disabled={currentRoster.length === 0 || isExporting}>
            <TbTableExport size={14} /> {details.export_excel}
          </Button>
        </div>
      </header>

      <section className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>{details.total_attendees}</span>
          <span className={styles.metricValue}>
            {currentRoster.length}
            {maxAttendeesVal ? ` / ${maxAttendeesVal}` : ""}
          </span>
        </div>

        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>{details.checked_in_attendees}</span>
          <span className={styles.metricValue}>
            {checkedInCount} / {currentRoster.length}
          </span>
        </div>
      </section>

      <div className={styles.controlsRow}>
        <div className={styles.searchWrapper}>
          <SearchInput
            placeholder={details.search_placeholder}
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>
      </div>

      <TableToolbar
        selection={{
          count: selectedISTids.size,
          label: selectedISTids.size === 1 ? details.selected_count : details.selected_count_plural,
          onClear: () => setSelectedISTids(new Set()),
          clearLabel: details.clear_selection,
          actions: (
            <Button
              type="button"
              variant="solid"
              color="primary"
              size="sm"
              onClick={() =>
                setEmailTargetISTids(selectedISTids.size > 0 ? Array.from(selectedISTids) : "all")
              }>
              <FiMail size={14} /> {details.send_email_selected}
            </Button>
          ),
        }}
      />

      <DataTable
        data={filteredAttendees}
        columns={columns}
        enableRowSelection={true}
        selectedRowIds={selectedISTids}
        onSelectionChange={setSelectedISTids}
        getRowId={(row) => row.istid}
        rowActions={renderAttendeeMenuItems}
        actionsTitle={details.attendee_actions}
        responsive="cards"
        emptyMessage={<EmptyState title={details.empty_title} description={details.empty_desc} />}
      />

      {emailTargetAttendees && (
        <EmailComposerModal
          open={Boolean(emailTargetAttendees)}
          onClose={() => setEmailTargetISTids(null)}
          title={
            emailTargetAttendees.length === 1
              ? `Enviar Email: ${emailTargetAttendees[0].name}`
              : `Enviar Email: ${event.title}`
          }
          recipientCount={emailTargetAttendees.length}
          initialSubject={`Informações sobre o evento ${event.title}`}
          initialBody={
            emailTargetAttendees.length === 1
              ? `Olá ${emailTargetAttendees[0].name},\n\nEntramos em contacto relativamente ao evento **${event.title}**...\n\nO teu código de bilhete: **${emailTargetAttendees[0].ticket_code || "N/A"}**\n\nCom os melhores cumprimentos,\nNEIIST`
              : `Olá {{name}},\n\nEntramos em contacto relativamente ao evento **${event.title}**...\n\nO teu código de bilhete: **{{ticket_code}}**\n\nCom os melhores cumprimentos,\nNEIIST`
          }
          variables={[
            {
              key: "name",
              label: "Nome do Participante",
              sampleValue: emailTargetAttendees[0]?.name || "Maria Silva",
            },
            {
              key: "istid",
              label: "IST ID",
              sampleValue: emailTargetAttendees[0]?.istid || "ist110000",
            },
            {
              key: "ticket_code",
              label: "Código do Bilhete",
              sampleValue: emailTargetAttendees[0]?.ticket_code || "BAD882",
            },
            {
              key: "event_title",
              label: "Nome do Evento",
              sampleValue: event.title || "Evento",
            },
          ]}
          sampleData={{
            name: emailTargetAttendees[0]?.name || "Maria Silva",
            istid: emailTargetAttendees[0]?.istid || "ist110000",
            ticket_code: emailTargetAttendees[0]?.ticket_code || "BAD882",
            event_title: event.title || "Evento",
          }}
          onSend={async ({ subject, body }) => {
            const recipientIstids =
              emailTargetISTids === "all" ? undefined : (emailTargetISTids ?? undefined);
            const res = await sendEventParticipantsEmailAction({
              eventId: event.id,
              subject,
              body,
              recipientIstids,
            });
            Alert.success(`Email enviado com sucesso para ${res.sentCount} participante(s)!`);
          }}
        />
      )}

      {responsesModalItem && (
        <Modal
          open={Boolean(responsesModalItem)}
          onClose={() => setResponsesModalItem(null)}
          title={details.responses_title.replace("{name}", responsesModalItem.name)}
          size="md">
          <div className={styles.responsesList}>
            {resolveFormResponses(responsesModalItem.form_responses, eventActivity?.signupFields, {
              yes: details.yes,
              no: details.no,
            }).map(({ key, label, value }) => (
              <div key={key} className={styles.responseItem}>
                <span className={styles.responseQuestion}>{label}</span>
                <span className={styles.responseAnswer}>{value || "—"}</span>
              </div>
            ))}
          </div>
          <div className={styles.modalFooterActions}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setResponsesModalItem(null)}>
              {details.close}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
