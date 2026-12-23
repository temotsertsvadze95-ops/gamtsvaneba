import { differenceInCalendarDays, format, formatDistanceToNow, isBefore, startOfDay, subDays } from "date-fns";
import { ka } from "date-fns/locale";

export const fmtDate = (d?: string | Date | null) => (d ? format(new Date(d), "dd.MM.yyyy") : "—");
export const fmtDateTime = (d?: string | Date | null) => (d ? format(new Date(d), "dd.MM.yyyy HH:mm") : "—");
export const fmtAgo = (d?: string | Date | null) => (d ? formatDistanceToNow(new Date(d), { addSuffix: true, locale: ka }) : "—");
export const toInputDate = (d?: string | Date | null) => (d ? format(new Date(d), "yyyy-MM-dd") : "");
export const isOverdue = (d?: string | Date | null) => !!d && isBefore(new Date(d), startOfDay(new Date()));
/** Care that slipped more than a week: the only lateness that earns red in long lists. */
export const isLongOverdue = (d?: string | Date | null) => !!d && isBefore(new Date(d), subDays(startOfDay(new Date()), 7));
/** Next care as words a crew reads at a glance: "დღეს", "3 დღეში", "12 დღით გვიან". */
export const fmtDue = (d?: string | Date | null) => {
  if (!d) return "გრაფიკის გარეშე";
  const n = differenceInCalendarDays(new Date(d), new Date());
  return n === 0 ? "დღეს" : n === 1 ? "ხვალ" : n > 0 ? `${n} დღეში` : `${-n} დღით გვიან`;
};
