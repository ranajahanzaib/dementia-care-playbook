import { authorize, canManage, sameOrigin } from "@/lib/authorization";
import { auditLogs, careProfiles, db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
const list = z.array(z.string().trim().min(1).max(300)).max(12).default([]);
const profile = z.object({
  circleId: z.string(),
  preferredName: z.string().trim().min(1).max(100),
  preferences: z.object({
    communication: list,
    routines: list,
    activities: list,
    distress: list,
    boundaries: list,
    accessibility: list,
    excludedStrategies: list,
  }),
});
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("circleId") || "";
  if (!(await authorize(id)))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const [row] = await db
    .select()
    .from(careProfiles)
    .where(eq(careProfiles.circleId, id));
  return Response.json(row || null);
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const p = profile.safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid profile" }, { status: 400 });
  const m = await authorize(p.data.circleId);
  if (!m || !canManage(m.role))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  await db.transaction(async (tx) => {
    const values = {
      preferredName: p.data.preferredName,
      preferences: p.data.preferences,
      updatedAt: new Date(),
    };
    await tx
      .insert(careProfiles)
      .values({ circleId: p.data.circleId, ...values })
      .onConflictDoUpdate({ target: careProfiles.circleId, set: values });
    await tx
      .insert(auditLogs)
      .values({
        id: randomUUID(),
        circleId: p.data.circleId,
        actorId: m.userId,
        action: "profile.updated",
      });
  });
  return Response.json({ ok: true });
}
