import { format, formatDistanceToNow, isBefore, startOfDay, subDays } from "date-fns";
import { ka } from "date-fns/locale";

export const fmtDate = (d?: string | Date | null) => (d ? format(new Date(d), "dd.MM.yyyy") : "—");
export const fmtDateTime = (d?: string | Date | null) => (d ? format(new Date(d), "dd.MM.yyyy HH:mm") : "—");
export const fmtAgo = (d?: string | Date | null) => (d ? formatDistanceToNow(new Date(d), { addSuffix: true, locale: ka }) : "—");
export const toInputDate = (d?: string | Date | null) => (d ? format(new Date(d), "yyyy-MM-dd") : "");
export const isOverdue = (d?: string | Date | null) => !!d && isBefore(new Date(d), startOfDay(new Date()));
/** Care that slipped more than a week: the only lateness that earns red in long lists. */
export const isLongOverdue = (d?: string | Date | null) => !!d && isBefore(new Date(d), subDays(startOfDay(new Date()), 7));
