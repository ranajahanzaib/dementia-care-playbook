import { authorize, canManage, sameOrigin } from "@/lib/authorization";
import {
  auditLogs,
  careProfiles,
  careShifts,
  db,
  playbookEntries,
  shareLinks,
} from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export async function GET(req: Request) {
  const circleId = new URL(req.url).searchParams.get("circleId") || "",
    m = await authorize(circleId);
  if (!m || !canManage(m.role))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const links = await db
    .select({
      id: shareLinks.id,
      expiresAt: shareLinks.expiresAt,
      revokedAt: shareLinks.revokedAt,
    })
    .from(shareLinks)
    .where(eq(shareLinks.circleId, circleId));
  return Response.json(links);
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const p = z
    .discriminatedUnion("action", [
      z.object({
        action: z.literal("create"),
        circleId: z.string(),
        sections: z
          .array(z.enum(["name", "preferences", "responsibilities"]))
          .min(1),
        hours: z.number().int().min(1).max(24),
      }),
      z.object({
        action: z.literal("revoke"),
        circleId: z.string(),
        id: z.string(),
      }),
    ])
    .safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid request" }, { status: 400 });
  const d = p.data,
    m = await authorize(d.circleId);
  if (!m || !canManage(m.role))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  if (d.action === "revoke") {
    await db
      .update(shareLinks)
      .set({ revokedAt: new Date() })
      .where(and(eq(shareLinks.id, d.id), eq(shareLinks.circleId, d.circleId)));
    return Response.json({ ok: true });
  }
  const [profile] = await db
    .select()
    .from(careProfiles)
    .where(eq(careProfiles.circleId, d.circleId));
  const entries = await db
    .select()
    .from(playbookEntries)
    .where(
      and(
        eq(playbookEntries.circleId, d.circleId),
        eq(playbookEntries.status, "active"),
      ),
    );
  const shifts = await db
    .select()
    .from(careShifts)
    .where(eq(careShifts.circleId, d.circleId));
  const snapshot = {
    updatedAt: new Date().toISOString(),
    ...(d.sections.includes("name")
      ? { name: profile?.preferredName || "Care summary" }
      : {}),
    ...(d.sections.includes("preferences")
      ? { preferences: entries.map((e) => e.title + " — " + e.body) }
      : {}),
    ...(d.sections.includes("responsibilities")
      ? {
          responsibilities: shifts
            .filter((s) => s.endsAt > new Date())
            .slice(0, 10)
            .map((s) => s.title + " · " + s.startsAt.toISOString()),
        }
      : {}),
  };
  const token = randomBytes(32).toString("hex"),
    id = randomUUID();
  await db.transaction(async (tx) => {
    await tx
      .insert(shareLinks)
      .values({
        id,
        circleId: d.circleId,
        tokenHash: hash(token),
        expiresAt: new Date(Date.now() + d.hours * 3600000),
        snapshot,
        createdBy: m.userId,
      });
    await tx
      .insert(auditLogs)
      .values({
        id: randomUUID(),
        circleId: d.circleId,
        actorId: m.userId,
        action: "share.created",
        entityId: id,
      });
  });
  return Response.json({
    id,
    url:
      (process.env.BETTER_AUTH_URL || "http://localhost:3000") +
      "/share/" +
      token,
  });
}
