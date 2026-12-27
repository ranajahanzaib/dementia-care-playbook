import {
  authorize,
  canManage,
  canWrite,
  sameOrigin,
} from "@/lib/authorization";
import { outcomes, scenarios } from "@/lib/content";
import {
  auditLogs,
  db,
  episodeLogs,
  episodeRevisions,
  playbookEntries,
  playbookRevisions,
} from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
const common = { circleId: z.string().min(1), id: z.string().optional() };
const body = z.discriminatedUnion("kind", [
  z.object({
    ...common,
    kind: z.literal("episode"),
    scenario: z
      .number()
      .int()
      .min(0)
      .max(scenarios.length - 1),
    date: z.iso.datetime(),
    caregiver: z.string().max(120),
    strategy: z.string().max(500),
    outcome: z.enum(outcomes),
    notes: z.string().max(5000),
    context: z.string().max(2000).default(""),
  }),
  z.object({
    ...common,
    kind: z.literal("entry"),
    title: z.string().trim().min(1).max(120),
    text: z.string().trim().min(1).max(5000),
    category: z
      .enum([
        "communication",
        "routine",
        "activity",
        "environment",
        "boundary",
        "approach",
        "observation",
      ])
      .default("observation"),
    archived: z.boolean().default(false),
  }),
]);
export async function GET(req: Request) {
  const circleId = new URL(req.url).searchParams.get("circleId") || "";
  if (!(await authorize(circleId)))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const historyId = new URL(req.url).searchParams.get("history");
  if (historyId) {
    const [episode] = await db
      .select()
      .from(episodeLogs)
      .where(
        and(eq(episodeLogs.id, historyId), eq(episodeLogs.circleId, circleId)),
      );
    if (!episode)
      return Response.json({ error: "Record unavailable" }, { status: 404 });
    return Response.json(
      await db
        .select()
        .from(episodeRevisions)
        .where(eq(episodeRevisions.episodeId, historyId)),
    );
  }
  const episodes = await db
    .select()
    .from(episodeLogs)
    .where(eq(episodeLogs.circleId, circleId));
  const entries = await db
    .select()
    .from(playbookEntries)
    .where(eq(playbookEntries.circleId, circleId));
  return Response.json({
    episodes: episodes.sort(
      (a, b) => b.occurredAt.getTime() - a.occurredAt.getTime(),
    ),
    entries,
  });
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Invalid record" }, { status: 400 });
  const p = parsed.data,
    m = await authorize(p.circleId);
  if (!m || !canWrite(m.role))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  try {
    const id = p.id || randomUUID();
    await db.transaction(async (tx) => {
      if (p.kind === "episode") {
        const values = {
          scenarioId: String(p.scenario),
          occurredAt: new Date(p.date),
          caregiverName: p.caregiver,
          strategy: p.strategy,
          outcome: p.outcome,
          notes: p.notes,
          context: p.context,
        };
        if (p.id) {
          const [old] = await tx
            .select()
            .from(episodeLogs)
            .where(
              and(eq(episodeLogs.id, id), eq(episodeLogs.circleId, p.circleId)),
            )
            .for("update");
          if (!old) throw Error("Record unavailable");
          await tx
            .insert(episodeRevisions)
            .values({
              id: randomUUID(),
              episodeId: id,
              snapshot: old,
              authorId: m.userId,
            });
          await tx
            .update(episodeLogs)
            .set({
              ...values,
              caregiverName: old.caregiverName,
              revision: old.revision + 1,
            })
            .where(eq(episodeLogs.id, id));
        } else
          await tx
            .insert(episodeLogs)
            .values({
              id,
              circleId: p.circleId,
              caregiverId: m.userId,
              ...values,
            });
      } else {
        if (p.archived && !canManage(m.role))
          throw Error("Only coordinators can archive entries");
        const values = {
          title: p.title,
          body: p.text,
          category: p.category,
          status: p.archived ? "archived" : "active",
        };
        if (p.id) {
          const [old] = await tx
            .select()
            .from(playbookEntries)
            .where(
              and(
                eq(playbookEntries.id, id),
                eq(playbookEntries.circleId, p.circleId),
              ),
            )
            .for("update");
          if (!old) throw Error("Record unavailable");
          if (!canManage(m.role))
            throw Error("Only coordinators can approve changes");
          await tx
            .insert(playbookRevisions)
            .values({
              id: randomUUID(),
              entryId: id,
              snapshot: old,
              authorId: m.userId,
            });
          await tx
            .update(playbookEntries)
            .set({ ...values, revision: old.revision + 1 })
            .where(eq(playbookEntries.id, id));
        } else
          await tx
            .insert(playbookEntries)
            .values({
              id,
              circleId: p.circleId,
              authorId: m.userId,
              ...values,
            });
      }
      await tx
        .insert(auditLogs)
        .values({
          id: randomUUID(),
          circleId: p.circleId,
          actorId: m.userId,
          action: p.kind + (p.id ? ".updated" : ".created"),
          entityId: id,
        });
    });
    return Response.json({ id });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Could not save record" },
      { status: 409 },
    );
  }
}
