import { authorize } from "@/lib/authorization";
import { careShifts, db } from "@/lib/db";
import { eq } from "drizzle-orm";
function escape(value: string) {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("\n", "\\n")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\r", "");
}
function stamp(d: Date) {
  return d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}
export async function GET(req: Request) {
  const circleId = new URL(req.url).searchParams.get("circleId") || "";
  if (!(await authorize(circleId)))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const shifts = await db
    .select()
    .from(careShifts)
    .where(eq(careShifts.circleId, circleId));
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CareCircle//Schedule//EN",
    ...shifts.flatMap((s) => [
      "BEGIN:VEVENT",
      "UID:" + s.id + "@carecircle",
      "DTSTAMP:" + stamp(new Date()),
      "DTSTART:" + stamp(s.startsAt),
      "DTEND:" + stamp(s.endsAt),
      "SUMMARY:" + escape(s.title),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="care-schedule.ics"',
      "Cache-Control": "no-store",
    },
  });
}
