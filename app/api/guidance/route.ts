import { authorize, sameOrigin } from "@/lib/authorization";
import {
  careProfiles,
  db,
  episodeLogs,
  guidedAnswers,
  guidedSessions,
  resourcesTable,
  strategyRules,
  strategyVersions,
} from "@/lib/db";
import { selectStrategies, type Strategy } from "@/lib/strategy-engine";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
const input = z.object({
  sessionId: z.string().uuid().optional(),
  notes: z.array(z.string().max(1000)).length(4).optional(),
  circleId: z.string(),
  urgent: z.boolean(),
  scenario: z.string().nullable(),
  context: z.string(),
  need: z.string(),
  tried: z.string(),
  excluded: z.array(z.string()),
  unsuccessful: z.array(z.string()),
  helpful: z.array(z.string()),
});
const rules = z.object({
  exclusions: z.array(z.string()).default([]),
  contexts: z.array(z.string()).default([]),
});
export async function POST(req: Request) {
  if (!sameOrigin(req))
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: "Invalid answers" }, { status: 400 });
  const member = await authorize(p.data.circleId);
  if (!member) return Response.json({ error: "Forbidden" }, { status: 403 });
  if (p.data.sessionId) {
    const id = p.data.sessionId;
    await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(guidedSessions)
        .values({ id, circleId: p.data.circleId, userId: member.userId })
        .onConflictDoNothing()
        .returning({ id: guidedSessions.id });
      if (inserted.length)
        await tx
          .insert(guidedAnswers)
          .values(
            [
              p.data.scenario || "Not sure",
              p.data.context,
              p.data.need,
              p.data.tried,
            ].map((answer, position) => ({
              sessionId: id,
              position,
              answer:
                answer +
                (p.data.notes?.[position] ? "\n" + p.data.notes[position] : ""),
            })),
          );
    });
  }
  if (p.data.urgent) return Response.json({ kind: "urgent" });
  const [profile] = await db
    .select()
    .from(careProfiles)
    .where(eq(careProfiles.circleId, p.data.circleId));
  const prefs = z
    .object({ excludedStrategies: z.array(z.string()).default([]) })
    .passthrough()
    .safeParse(profile?.preferences || {});
  const history = await db
    .select()
    .from(episodeLogs)
    .where(
      and(
        eq(episodeLogs.circleId, p.data.circleId),
        eq(episodeLogs.scenarioId, p.data.scenario || ""),
      ),
    );
  const answers = {
    ...p.data,
    excluded: [
      ...p.data.excluded,
      ...(prefs.success ? prefs.data.excludedStrategies : []),
    ],
    unsuccessful: [
      ...p.data.unsuccessful,
      ...history
        .filter((e) =>
          ["Not helpful", "Situation worsened"].includes(e.outcome),
        )
        .map((e) => e.strategy),
    ],
    helpful: [
      ...p.data.helpful,
      ...history.filter((e) => e.outcome === "Helpful").map((e) => e.strategy),
    ],
  };
  const rows = await db
    .select()
    .from(strategyVersions)
    .innerJoin(strategyRules, eq(strategyRules.versionId, strategyVersions.id))
    .where(eq(strategyVersions.status, "published"));
  const content: Strategy[] = rows.flatMap(
    ({ strategy_versions: v, strategy_rules: r }) => {
      const rule = rules.safeParse(v.rules),
        steps = z.array(z.string()).safeParse(v.steps),
        sources = z.array(z.string()).safeParse(v.sourceIds);
      return rule.success && steps.success && sources.success
        ? [
            {
              id: v.templateId,
              version: v.version,
              scenarioIds: [r.scenarioId],
              steps: steps.data,
              sourceIds: sources.data,
              status: v.status,
              ...rule.data,
            },
          ]
        : [];
    },
  );
  const selection = selectStrategies(answers, content);
  const ids =
    selection.kind === "options"
      ? [
          ...new Set([
            ...selection.primary.sourceIds,
            ...(selection.alternative?.sourceIds || []),
          ]),
        ]
      : [];
  const sources = ids.length
    ? await db
        .select({
          id: resourcesTable.id,
          title: resourcesTable.title,
          url: resourcesTable.url,
          organization: resourcesTable.organization,
        })
        .from(resourcesTable)
        .where(inArray(resourcesTable.id, ids))
    : [];
  return Response.json({ ...selection, sources });
}
