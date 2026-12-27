import { Temporal } from "@js-temporal/polyfill";
export function overlaps(
  a: { start: Date; end: Date },
  b: { start: Date; end: Date },
) {
  return a.start < b.end && b.start < a.end;
}
export function weeklyOccurrences(
  start: string,
  end: string,
  zone: string,
  count: number,
) {
  const from = Temporal.Instant.from(start).toZonedDateTimeISO(zone);
  const until = Temporal.Instant.from(end).toZonedDateTimeISO(zone);
  return Array.from({ length: count }, (_, i) => ({
    start: new Date(from.add({ weeks: i }).epochMilliseconds),
    end: new Date(until.add({ weeks: i }).epochMilliseconds),
  }));
}
