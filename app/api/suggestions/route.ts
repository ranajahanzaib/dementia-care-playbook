import {
  authorize,
  canManage,
  canWrite,
  sameOrigin,
} from "@/lib/authorization";
import {
  auditLogs,
  db,
  playbookEntries,
  playbookRevisions,
  playbookSuggestions,
} from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
export async function GET(req: Request) {
  const circleId = new URL(req.url).searchParams.get("circleId") || "",
    m = await authorize(circleId);
  if (!m) return Response.json({ error: "Forbidden" }, { status: 403 });
  return Response.json({
    role: m.role,
    suggestions: await db
      .select()
      .from(playbookSuggestions)
      .where(eq(playbookSuggestions.circleId, circleId)),
  });
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const p = z
    .discriminatedUnion("action", [
      z.object({
        action: z.literal("suggest"),
        circleId: z.string(),
        entryId: z.string(),
        title: z.string().trim().min(1).max(120),
        body: z.string().trim().min(1).max(5000),
        category: z.enum([
          "communication",
          "routine",
          "activity",
          "environment",
          "boundary",
          "approach",
          "observation",
        ]),
      }),
      z.object({
        action: z.enum(["approve", "reject"]),
        circleId: z.string(),
        id: z.string(),
      }),
    ])
    .safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid suggestion" }, { status: 400 });
  const d = p.data,
    m = await authorize(d.circleId);
  if (!m || !canWrite(m.role) || (d.action !== "suggest" && !canManage(m.role)))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  try {
    await db.transaction(async (tx) => {
      if (d.action === "suggest") {
        const [entry] = await tx
          .select()
          .from(playbookEntries)
          .where(
            and(
              eq(playbookEntries.id, d.entryId),
              eq(playbookEntries.circleId, d.circleId),
            ),
          );
        if (!entry) throw Error("Entry unavailable");
        await tx
          .insert(playbookSuggestions)
          .values({
            id: randomUUID(),
            circleId: d.circleId,
            entryId: d.entryId,
            authorId: m.userId,
            title: d.title,
            body: d.body,
            category: d.category,
          });
        return;
      }
      const [s] = await tx
        .select()
        .from(playbookSuggestions)
        .where(
          and(
            eq(playbookSuggestions.id, d.id),
            eq(playbookSuggestions.circleId, d.circleId),
          ),
        )
        .for("update");
      if (!s || s.status !== "pending") throw Error("Suggestion unavailable");
      if (d.action === "approve") {
        const [entry] = await tx
          .select()
          .from(playbookEntries)
          .where(
            and(
              eq(playbookEntries.id, s.entryId),
              eq(playbookEntries.circleId, d.circleId),
            ),
          )
          .for("update");
        if (!entry) throw Error("Entry unavailable");
        await tx
          .insert(playbookRevisions)
          .values({
            id: randomUUID(),
            entryId: entry.id,
            snapshot: entry,
            authorId: m.userId,
          });
        await tx
          .update(playbookEntries)
          .set({
            title: s.title,
            body: s.body,
            category: s.category,
            revision: entry.revision + 1,
          })
          .where(eq(playbookEntries.id, entry.id));
      }
      await tx
        .update(playbookSuggestions)
        .set({ status: d.action === "approve" ? "approved" : "rejected" })
        .where(eq(playbookSuggestions.id, s.id));
      await tx
        .insert(auditLogs)
        .values({
          id: randomUUID(),
          circleId: d.circleId,
          actorId: m.userId,
          action: "suggestion." + d.action,
          entityId: s.id,
        });
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Could not update suggestion" },
      { status: 409 },
    );
  }
}
