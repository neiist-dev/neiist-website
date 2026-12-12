import { Suspense } from "react";
import Calendar from "@/components/activities/Calendar";
import { syncNotionEventsToDb } from "@/utils/eventsUtils";
import { ColorfulText } from "@neiist/ui";
import styles from "@/styles/pages/Activities.module.css";
import {
  getActivitiesEvents,
  getActivitiesEventsNoCache,
  getUserTickets,
} from "@/lib/db/repositories/event.repository";
import { getAuthenticatedUser } from "@/lib/auth";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isValidLocale, LocaleParams } from "@/i18n/i18n-config";
import GlobalLoading from "@/app/loading";

interface ActivitiesPageProps {
  params: LocaleParams;
  searchParams: Promise<{ eventId?: string }>;
}

async function getEventsAndSubscriptions() {
  const session = await getAuthenticatedUser();
  const istid = session?.user.istid ?? null;

  const [initialEvents, userTickets] = await Promise.all([
    getActivitiesEvents(true),
    istid ? getUserTickets(istid) : Promise.resolve([]),
  ]);
  let events = initialEvents;

  // If no events in DB, sync from Notion
  if (events.length === 0) {
    await syncNotionEventsToDb();
    events = await getActivitiesEventsNoCache(true);
  }

  const signedUpEventIds = istid
    ? events.filter((event) => event.subscribers?.includes(istid)).map((event) => event.id)
    : [];

  const ticketOrdersByEventId: Record<string, string> = {};
  for (const t of userTickets) {
    if (t.event_id && t.order_number) ticketOrdersByEventId[t.event_id] = t.order_number;
  }

  return { events, signedUpEventIds, ticketOrdersByEventId };
}

async function ActivitiesContent({ params, searchParams }: ActivitiesPageProps) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale);

  const { eventId } = await searchParams;
  const { events, signedUpEventIds, ticketOrdersByEventId } = await getEventsAndSubscriptions();

  return (
    <div className={styles.container}>
      <ColorfulText as="h1" className={styles.title} text={dict.activities.title} />
      <Calendar
        events={events}
        signedUpEventIds={signedUpEventIds}
        ticketOrdersByEventId={ticketOrdersByEventId}
        initialSelectedEventId={eventId}
        dict={dict.activities}
        currentLocale={locale}
      />
    </div>
  );
}

export default function ActivitiesPage(props: ActivitiesPageProps) {
  return (
    <Suspense fallback={<GlobalLoading />}>
      <ActivitiesContent {...props} />
    </Suspense>
  );
}
