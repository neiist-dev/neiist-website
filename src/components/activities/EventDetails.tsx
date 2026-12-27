"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { IoLocationOutline, IoShareOutline } from "react-icons/io5";
import { MdAccessTime } from "react-icons/md";
import { formatEventDateTime } from "@/utils/calendarUtils";
import { getEventIcon } from "@/components/activities/EventIcons";
import Linkify from "linkify-react";
import { Alert, Modal, Button, Badge } from "@neiist/ui";
import { useUser } from "@/context/UserContext";
import { ActivityType, type Activity } from "@/types/events";
import styles from "@/styles/components/activities/EventDetails.module.css";
import type { Dictionary } from "@/i18n/dictionaries";

function renderEventIcon(iconName?: string, size = 28) {
  const IconComponent = getEventIcon(iconName);
  return <IconComponent size={size} />;
}

interface EventDetailsProps {
  event: Activity;
  onClose: () => void;
  isSignedUp: boolean;
  orderNumber?: string | null;
  onUpdate?: (_updatedEvent?: Activity) => void;
  dict: Dictionary["activities"]["details"];
  locale?: string;
}

export default function EventDetails({
  event,
  onClose,
  isSignedUp,
  orderNumber,
  dict,
  locale = "pt",
}: EventDetailsProps) {
  const router = useRouter();
  const { user } = useUser();
  const currentIstid = user?.istid ?? undefined;

  const [currentTimestamp] = useState(() => Date.now());

  const act = event;
  const resolvedIconName = act.customIcon || "FaCalendar";

  const { startDate, endDate, startTime, endTime, isAllDay } = formatEventDateTime(act);

  const subscriberCount = act.subscriberCount ?? 0;
  const signupActivity = act.type !== ActivityType._MEETING ? act : null;
  const eventActivity = act.type === ActivityType._EVENT ? act : null;
  const signupEnabled = Boolean(signupActivity?.signupEnabled);
  const signupDeadline = signupActivity?.signupDeadline ?? null;
  const maxAttendees = signupActivity?.maxAttendees ?? null;
  const ticketProductId = eventActivity?.ticketProductId ?? null;
  const ticketPrice = eventActivity?.ticketPrice ?? null;
  const isAdventOfCode = act.type === ActivityType._ADVENT_OF_CODE;

  const maxAttendeesNum = maxAttendees ? Number(maxAttendees) : Infinity;
  const isDeadlinePassed = Boolean(
    signupDeadline && currentTimestamp > new Date(signupDeadline).getTime()
  );
  const isEventEnded = Boolean(event.end && currentTimestamp > new Date(event.end).getTime());
  const isFull = maxAttendeesNum < Infinity && subscriberCount >= maxAttendeesNum;
  const canSignUp = signupEnabled && !isDeadlinePassed && !isEventEnded && !isFull;

  useEffect(() => {
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const handleClose = useCallback(() => {
    document.body.style.overflow = "";
    onClose();
  }, [onClose]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => e.key === "Escape" && handleClose();
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [handleClose]);

  const handleShare = () => {
    const url = `${window.location.origin}/${locale}/activities?eventId=${event.id}`;
    navigator.clipboard.writeText(url);
    Alert.success(dict.link_copied);
  };

  const remainingSpots =
    maxAttendeesNum < Infinity ? Math.max(0, maxAttendeesNum - subscriberCount) : null;

  return (
    <Modal open={true} onClose={handleClose} size="md" closeLabel={dict.close}>
      <Modal.Header onClose={handleClose} closeLabel={dict.close}>
        <div className={styles.modalHeaderTitle}>
          <div className={styles.eventIcon}>{renderEventIcon(resolvedIconName, 28)}</div>
          <h2 className={styles.eventTitle}>{event.title || dict.untitled_event}</h2>
          <Button
            variant="ghost"
            size="icon"
            shape="pill"
            onClick={handleShare}
            title={dict.share_title}
            aria-label={dict.share_title}>
            <IoShareOutline size={18} />
          </Button>
        </div>
      </Modal.Header>

      <Modal.Body className={styles.modalBody}>
        <div className={styles.detailsSection}>
          <div className={styles.detailRow}>
            <MdAccessTime size={20} className={styles.detailIcon} />
            {isAllDay ? (
              <span>{startDate === endDate ? `${startDate}` : `${startDate} → ${endDate}`}</span>
            ) : startDate === endDate ? (
              <span>
                {startDate} | {startTime} - {endTime}
              </span>
            ) : (
              <span>
                {startDate} → {endDate} | {startTime} - {endTime}
              </span>
            )}
          </div>
          {(Array.isArray(event.location)
            ? event.location.length > 0
            : Boolean(event.location)) && (
            <div className={styles.detailRow}>
              <IoLocationOutline size={20} className={styles.detailIcon} />
              <span>
                {Array.isArray(event.location) ? event.location.join(", ") : event.location}
              </span>
            </div>
          )}

          {remainingSpots !== null && (
            <div className={styles.badgeRow}>
              {remainingSpots === 0 ? (
                <Badge variant="danger" size="md">
                  {dict.labels.capacity_reached}
                </Badge>
              ) : remainingSpots < Math.max(3, maxAttendeesNum * 0.1) ? (
                <Badge variant="tertiary" size="md">
                  {remainingSpots} {dict.labels.spots_remaining}
                </Badge>
              ) : (
                <Badge variant="secondary" size="md">
                  {remainingSpots} {dict.labels.available_spots}
                </Badge>
              )}
            </div>
          )}
        </div>

        {event.description && (
          <div className={styles.descriptionSection}>
            <Linkify
              options={{
                target: "_blank",
                rel: "noopener noreferrer",
                attributes: { className: styles.descriptionLink },
              }}>
              {event.description}
            </Linkify>
          </div>
        )}
      </Modal.Body>

      {(isSignedUp || canSignUp) && (
        <Modal.Footer className={styles.modalFooter}>
          {isSignedUp ? (
            <Button
              variant="solid"
              color="primary"
              fullWidth
              size="lg"
              onClick={() => {
                handleClose();
                router.push(
                  isAdventOfCode
                    ? `/${locale}/aoc`
                    : orderNumber
                      ? `/${locale}/my-tickets?orderId=${encodeURIComponent(orderNumber)}`
                      : `/${locale}/activities/${event.id}/ticket`
                );
              }}>
              {dict.buttons.view_ticket}
            </Button>
          ) : isAdventOfCode ? (
            <Button
              variant="solid"
              color="primary"
              fullWidth
              size="lg"
              onClick={() => {
                handleClose();
                router.push(`/${locale}/aoc`);
              }}>
              {dict.buttons.sign_up}
            </Button>
          ) : ticketProductId && canSignUp ? (
            <Button
              variant="solid"
              color="primary"
              fullWidth
              size="lg"
              disabled={!currentIstid}
              onClick={() => {
                handleClose();
                router.push(`/${locale}/shop/${ticketProductId}`);
              }}>
              {!currentIstid
                ? dict.please_login
                : Number(ticketPrice || 0) > 0
                  ? `${dict.buttons.buy_ticket} (${ticketPrice}€)`
                  : dict.buttons.sign_up}
            </Button>
          ) : null}
        </Modal.Footer>
      )}
    </Modal>
  );
}
