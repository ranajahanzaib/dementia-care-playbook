import { authorize, canWrite, sameOrigin } from "@/lib/authorization";
import { auditLogs, db, handovers, members } from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("circleId") || "";
  if (!(await authorize(id)))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  return Response.json(
    await db.select().from(handovers).where(eq(handovers.circleId, id)),
  );
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const p = z
    .discriminatedUnion("action", [
      z.object({
        action: z.literal("create"),
        circleId: z.string(),
        toId: z.string(),
        notes: z.string().max(3000),
      }),
      z.object({
        action: z.literal("acknowledge"),
        circleId: z.string(),
        id: z.string(),
      }),
    ])
    .safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid handover" }, { status: 400 });
  const d = p.data,
    m = await authorize(d.circleId);
  if (!m || !canWrite(m.role))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  if (d.action === "create") {
    const [recipient] = await db
      .select()
      .from(members)
      .where(and(eq(members.circleId, d.circleId), eq(members.userId, d.toId)));
    if (!recipient)
      return Response.json({ error: "Invalid recipient" }, { status: 400 });
    const id = randomUUID();
    await db.transaction(async (tx) => {
      await tx
        .insert(handovers)
        .values({
          id,
          circleId: d.circleId,
          fromId: m.userId,
          toId: d.toId,
          notes: d.notes,
        });
      await tx
        .insert(auditLogs)
        .values({
          id: randomUUID(),
          circleId: d.circleId,
          actorId: m.userId,
          action: "handover.created",
          entityId: id,
        });
    });
  } else {
    const [row] = await db
      .update(handovers)
      .set({ acknowledgedAt: new Date() })
      .where(
        and(
          eq(handovers.id, d.id),
          eq(handovers.circleId, d.circleId),
          eq(handovers.toId, m.userId),
        ),
      )
      .returning();
    if (!row)
      return Response.json({ error: "Handover unavailable" }, { status: 403 });
  }
  return Response.json({ ok: true });
}
