import { getAuth } from "@/lib/auth";
import { sameOrigin } from "@/lib/authorization";
import { contentReviews, db, strategyVersions } from "@/lib/db";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { randomUUID } from "node:crypto";
import { z } from "zod";
async function reviewer() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  const ids = (process.env.CONTENT_REVIEWER_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return session && ids.includes(session.user.id) ? session.user.id : null;
}
export async function GET() {
  if (!(await reviewer()))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  return Response.json({ versions: await db.select().from(strategyVersions) });
}
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const actor = await reviewer();
  if (!actor) return Response.json({ error: "Forbidden" }, { status: 403 });
  const p = z
    .object({
      id: z.string(),
      status: z.enum(["draft", "review-ready", "published", "archived"]),
      attestation: z.boolean().default(false),
    })
    .safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid request" }, { status: 400 });
  const { id, status, attestation } = p.data;
  if (status === "published" && !attestation)
    return Response.json(
      { error: "Professional review attestation required" },
      { status: 400 },
    );
  try {
    await db.transaction(async (tx) => {
      const [v] = await tx
        .select()
        .from(strategyVersions)
        .where(eq(strategyVersions.id, id))
        .for("update");
      if (!v || (status === "published" && v.status !== "review-ready"))
        throw Error("Invalid content transition");
      if (status === "published")
        await tx
          .insert(contentReviews)
          .values({
            id: randomUUID(),
            versionId: id,
            reviewerId: actor,
            decision: "approved",
          });
      await tx
        .update(strategyVersions)
        .set({ status })
        .where(eq(strategyVersions.id, id));
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Invalid content transition" },
      { status: 409 },
    );
  }
}
export async function PUT(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  if (!(await reviewer()))
    return Response.json({ error: "Forbidden" }, { status: 403 });
  const p = z
    .object({
      templateId: z.string().min(1),
      steps: z.array(z.string().min(1).max(1000)).min(1).max(10),
      scenarioIds: z.array(z.string()).min(1),
      sourceIds: z.array(z.string()).min(1),
      contexts: z.array(z.string()).default([]),
      exclusions: z.array(z.string()).default([]),
    })
    .safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid draft" }, { status: 400 });
  const d = p.data;
  try {
    const id = await db.transaction(async (tx) => {
      const { sql } = await import("drizzle-orm");
      const {
        strategyTemplates,
        strategyRules,
        scenariosTable,
        resourcesTable,
      } = await import("@/lib/db");
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${d.templateId}, 1))`,
      );
      const [template] = await tx
        .select()
        .from(strategyTemplates)
        .where(eq(strategyTemplates.id, d.templateId));
      if (!template) throw Error("Unknown template");
      const scenarios = await tx.select().from(scenariosTable),
        sources = await tx.select().from(resourcesTable);
      if (
        d.scenarioIds.some((id) => !scenarios.some((s) => s.id === id)) ||
        d.sourceIds.some((id) => !sources.some((s) => s.id === id))
      )
        throw Error("Unknown reference");
      const versions = await tx
        .select()
        .from(strategyVersions)
        .where(eq(strategyVersions.templateId, d.templateId));
      const id = randomUUID(),
        version = Math.max(0, ...versions.map((v) => v.version)) + 1;
      await tx
        .insert(strategyVersions)
        .values({
          id,
          templateId: d.templateId,
          version,
          status: "draft",
          steps: d.steps,
          sourceIds: d.sourceIds,
          rules: { contexts: d.contexts, exclusions: d.exclusions },
        });
      for (const scenarioId of new Set(d.scenarioIds))
        await tx
          .insert(strategyRules)
          .values({
            id: randomUUID(),
            versionId: id,
            scenarioId,
            eligibility: {},
            exclusions: {},
          });
      return id;
    });
    return Response.json({ id });
  } catch {
    return Response.json({ error: "Could not create draft" }, { status: 400 });
  }
}
