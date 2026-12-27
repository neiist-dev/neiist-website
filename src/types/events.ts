export enum ActivityType {
  _EVENT = "event",
  _MEETING = "meeting",
  _ADVENT_OF_CODE = "advent_of_code",
}

export interface SignupField {
  id: string;
  label: string;
  type: "text" | "select" | "checkbox";
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

export type SignupFormResponses = Record<SignupField["id"], string | boolean>;

export interface DbActivity {
  id: string;
  title: string;
  description: string;
  url: string;
  location: string[];
  type: ActivityType;
  teams: string[];
  attendees: string[];
  start: Date;
  end: Date;
  all_day: boolean;
  last_edited_time: Date;
  signup_enabled: boolean;
  signup_deadline: Date | null;
  max_attendees: number | null;
  custom_icon: string | null;
  public: boolean;
  source_type: string;
  signup_fields?: SignupField[] | string | null;
  event_ticket_product_id?: number | null;
  event_ticket_price?: string | number | null;
  subscribers: string[];
  subscriber_count: string | number;
}

interface ActivityFields {
  id: string;
  title: string;
  description: string;
  start: Date;
  end: Date;
  allDay: boolean;
  location: string[];
  teams: string[];
  attendees: string[];
  public: boolean;
  customIcon: string | null;
  subscribers: string[];
  subscriberCount: number;
  url?: string;
  lastEditedTime?: Date;
  sourceType?: string;
}

export interface EventActivity extends ActivityFields {
  type: ActivityType._EVENT;
  signupEnabled: boolean;
  signupDeadline: Date | null;
  maxAttendees: number | null;
  ticketProductId?: number | null;
  ticketPrice?: number | null;
  signupFields?: SignupField[] | null;
}

export interface MeetingActivity extends ActivityFields {
  type: ActivityType._MEETING;
}

export interface AocActivity extends ActivityFields {
  type: ActivityType._ADVENT_OF_CODE;
  signupEnabled: boolean;
  signupDeadline: Date | null;
  maxAttendees: number | null;
}

export type Activity = EventActivity | AocActivity | MeetingActivity;

export interface Ticket {
  ticket_code: string;
  order_number: string | null;
  is_paid: boolean;
  form_responses: SignupFormResponses | null;
  checked_in_at: Date | null;
  checked_in_by: string | null;
  checked_in_by_name: string | null;
  signed_up_at: Date;

  istid: string;
  name: string;
  email?: string;
  photo?: string;
  attendee_istid?: string;
  attendee_name?: string;

  event_id?: string;
  event_title?: string;
  event_description?: string;
  event_location?: string[];
  event_start?: Date;
  event_end?: Date;
  event_all_day?: boolean;
  event_custom_icon?: string | null;
  variant_id?: number | null;
  variant_label?: string | null;
  variant_options?: Record<string, string> | null;
}

export interface CheckinResult {
  success: boolean;
  already_checked_in: boolean;
  attendee_name: string;
  attendee_istid: string;
  ticket_code: string;
  order_number: string | null;
  form_responses: SignupFormResponses | null;
  checked_in_at: Date;
  checked_in_by: string;
  checked_in_by_name: string;
  activity_id?: string;
  user_ist_id?: string;
  attended?: boolean;
}

export function mapDbRowToActivity(row: DbActivity): Activity {
  const parsedFields = Array.isArray(row.signup_fields)
    ? row.signup_fields
    : typeof row.signup_fields === "string"
      ? (JSON.parse(row.signup_fields) as SignupField[])
      : null;

  const base: ActivityFields = {
    id: row.id,
    title: row.title,
    description: row.description || "",
    url: row.url || "",
    location: row.location || [],
    teams: row.teams || [],
    attendees: row.attendees || [],
    start: new Date(row.start),
    end: new Date(row.end),
    allDay: Boolean(row.all_day),
    public: row.public,
    customIcon: row.custom_icon ?? null,
    subscribers: row.subscribers || [],
    subscriberCount: parseInt(String(row.subscriber_count), 10) || 0,
    lastEditedTime: row.last_edited_time ? new Date(row.last_edited_time) : undefined,
    sourceType: row.source_type,
  };

  if (row.type === ActivityType._MEETING) {
    return { ...base, type: ActivityType._MEETING };
  }

  const signupFields = {
    signupEnabled: Boolean(row.signup_enabled),
    signupDeadline: row.signup_deadline ? new Date(row.signup_deadline) : null,
    maxAttendees: row.max_attendees ?? null,
  };

  if (row.type === ActivityType._ADVENT_OF_CODE) {
    return { ...base, type: ActivityType._ADVENT_OF_CODE, ...signupFields };
  }

  return {
    ...base,
    type: ActivityType._EVENT,
    ...signupFields,
    ticketProductId: row.event_ticket_product_id ?? null,
    ticketPrice: row.event_ticket_price != null ? Number(row.event_ticket_price) : null,
    signupFields: parsedFields,
  };
}

export function mapDbRowToTicket(row: Ticket): Ticket {
  return {
    ...row,
    photo: row.photo || `/api/user/photo/${row.istid}`,
  };
}
