import { Temporal } from "@js-temporal/polyfill";
import { z } from "zod";
export const notificationPreferences = z.object({
  email: z.boolean().default(false),
  weekly: z.boolean().default(false),
  quietStart: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .default("22:00"),
  quietEnd: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .default("07:00"),
});
export function inQuietHours(
  zone: string,
  start: string,
  end: string,
  instant = Temporal.Now.instant(),
) {
  const time = instant
    .toZonedDateTimeISO(zone)
    .toPlainTime()
    .toString()
    .slice(0, 5);
  return start === end
    ? false
    : start < end
      ? time >= start && time < end
      : time >= start || time < end;
}
