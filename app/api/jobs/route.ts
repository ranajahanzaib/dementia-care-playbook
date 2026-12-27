import {
  careShifts,
  circlePolicies,
  db,
  episodeLogs,
  handovers,
  members,
  notifications,
  user,
  userPreferences,
} from "@/lib/db";
import { emailConfigured, sendAccountEmail } from "@/lib/email";
import {
  inQuietHours,
  notificationPreferences,
} from "@/lib/notification-policy";
import { Temporal } from "@js-temporal/polyfill";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { createHash, timingSafeEqual } from "node:crypto";
function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export async function POST(req: Request) {
  const secret = process.env.JOB_SECRET,
    provided = req.headers.get("authorization") || "";
  if (
    !secret ||
    !timingSafeEqual(
      Buffer.from(hash(provided)),
      Buffer.from(hash("Bearer " + secret)),
    )
  )
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const now = new Date(),
    soon = new Date(now.getTime() + 24 * 3600000);
  const shifts = await db
    .select()
    .from(careShifts)
    .where(and(gt(careShifts.startsAt, now), lt(careShifts.startsAt, soon)));
  for (const s of shifts) {
    const recipients = s.caregiverId
      ? [{ userId: s.caregiverId }]
      : await db
          .select({ userId: members.userId })
          .from(members)
          .where(and(eq(members.circleId, s.circleId)));
    for (const r of recipients)
      await db
        .insert(notifications)
        .values({
          id: hash(s.id + ":" + r.userId),
          userId: r.userId,
          circleId: s.circleId,
          kind: s.caregiverId ? "upcoming_shift" : "unclaimed_shift",
        })
        .onConflictDoNothing();
  }
  const pendingHandovers = await db
    .select()
    .from(handovers)
    .where(isNull(handovers.acknowledgedAt));
  for (const h of pendingHandovers)
    if (h.toId)
      await db
        .insert(notifications)
        .values({
          id: hash("handover:" + h.id),
          userId: h.toId,
          circleId: h.circleId,
          kind: "handover_reminder",
        })
        .onConflictDoNothing();
  const allPreferences = await db.select().from(userPreferences);
  for (const row of allPreferences) {
    const p = notificationPreferences.safeParse(row.preferences);
    if (p.success && p.data.weekly) {
      const week = Temporal.Now.zonedDateTimeISO(row.timezone).toPlainDate();
      const monday = week.subtract({ days: week.dayOfWeek - 1 }).toString();
      await db
        .insert(notifications)
        .values({
          id: hash("weekly:" + row.userId + ":" + monday),
          userId: row.userId,
          kind: "weekly_summary",
        })
        .onConflictDoNothing();
    }
  }
  const policies = await db.select().from(circlePolicies);
  for (const p of policies)
    if (p.retentionDays)
      await db
        .delete(episodeLogs)
        .where(
          and(
            eq(episodeLogs.circleId, p.circleId),
            lt(
              episodeLogs.occurredAt,
              new Date(now.getTime() - p.retentionDays * 86400000),
            ),
          ),
        );
  if (emailConfigured()) {
    const pending = await db
      .select({
        notice: notifications,
        email: user.email,
        prefs: userPreferences.preferences,
        zone: userPreferences.timezone,
      })
      .from(notifications)
      .innerJoin(user, eq(user.id, notifications.userId))
      .innerJoin(
        userPreferences,
        eq(userPreferences.userId, notifications.userId),
      );
    for (const n of pending) {
      const p = notificationPreferences.safeParse(n.prefs);
      if (
        !p.success ||
        !p.data.email ||
        n.notice.emailSentAt ||
        inQuietHours(n.zone, p.data.quietStart, p.data.quietEnd)
      )
        continue;
      // Claim before delivery to prevent duplicate sends from concurrent jobs.
      const [claimed] = await db
        .update(notifications)
        .set({ emailSentAt: now })
        .where(
          and(
            eq(notifications.id, n.notice.id),
            isNull(notifications.emailSentAt),
          ),
        )
        .returning();
      if (!claimed) continue;
      try {
        await sendAccountEmail(
          n.email,
          "CareCircle reminder",
          "You have an update in your CareCircle workspace.",
        );
      } catch {
        await db
          .update(notifications)
          .set({ emailSentAt: null })
          .where(eq(notifications.id, n.notice.id));
      }
    }
  }
  return Response.json({
    ok: true,
    checkedAt: Temporal.Now.instant().toString(),
  });
}
