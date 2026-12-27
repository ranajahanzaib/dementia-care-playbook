import { getAuth } from "@/lib/auth";
import { authorize, canManage, sameOrigin } from "@/lib/authorization";
import { circlePolicies, db, notifications, userPreferences } from "@/lib/db";
import { notificationPreferences } from "@/lib/notification-policy";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
export async function GET() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, session.user.id));
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, session.user.id));
  return Response.json({
    notifications: rows,
    preferences: notificationPreferences.parse(prefs?.preferences || {}),
    timezone: prefs?.timezone || "UTC",
  });
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const p = z
    .discriminatedUnion("action", [
      z.object({ action: z.literal("read"), id: z.string() }),
      z.object({
        action: z.literal("preferences"),
        timezone: z.string().refine((z) => {
          try {
            Intl.DateTimeFormat(undefined, { timeZone: z });
            return true;
          } catch {
            return false;
          }
        }),
        preferences: notificationPreferences,
      }),
      z.object({
        action: z.literal("retention"),
        circleId: z.string(),
        days: z.number().int().min(30).max(3650).nullable(),
      }),
    ])
    .safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid settings" }, { status: 400 });
  const d = p.data;
  if (d.action === "read")
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.id, d.id),
          eq(notifications.userId, session.user.id),
        ),
      );
  else if (d.action === "preferences")
    await db
      .insert(userPreferences)
      .values({
        userId: session.user.id,
        timezone: d.timezone,
        preferences: d.preferences,
      })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: { timezone: d.timezone, preferences: d.preferences },
      });
  else {
    const member = await authorize(d.circleId);
    if (!member || !canManage(member.role))
      return Response.json({ error: "Forbidden" }, { status: 403 });
    await db
      .insert(circlePolicies)
      .values({ circleId: d.circleId, retentionDays: d.days })
      .onConflictDoUpdate({
        target: circlePolicies.circleId,
        set: { retentionDays: d.days, updatedAt: new Date() },
      });
  }
  return Response.json({ ok: true });
}
