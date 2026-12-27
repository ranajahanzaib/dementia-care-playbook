import { approaches, resources, scenarioContent } from "../lib/content";
import {
  db,
  pool,
  resourcesTable,
  scenarioQuestions,
  scenariosTable,
  strategyRules,
  strategyTemplates,
  strategyVersions,
} from "../lib/db";
async function seed() {
  await db.transaction(async (tx) => {
    for (const s of scenarioContent) {
      const id = String(s.id);
      await tx
        .insert(scenariosTable)
        .values({ id, title: s.title, description: s.description })
        .onConflictDoNothing();
      for (const [position, question] of s.questions.entries())
        await tx
          .insert(scenarioQuestions)
          .values({ scenarioId: id, position, question })
          .onConflictDoNothing();
    }
    for (const r of resources)
      await tx
        .insert(resourcesTable)
        .values({
          id: r.id,
          organization: r.organization,
          title: r.title,
          url: r.url,
          verifiedAt: r.verified,
          provenance: r.status,
        })
        .onConflictDoUpdate({
          target: resourcesTable.id,
          set: {
            organization: r.organization,
            title: r.title,
            url: r.url,
            verifiedAt: r.verified,
            provenance: r.status,
          },
        });
    for (const a of approaches) {
      await tx
        .insert(strategyTemplates)
        .values({ id: a.id, description: a.title })
        .onConflictDoNothing();
      const versionId = a.id + "-1";
      await tx
        .insert(strategyVersions)
        .values({
          id: versionId,
          templateId: a.id,
          version: 1,
          status: "draft",
          steps: [a.text],
          rules: {},
          sourceIds: ["nia", "nia-behavior"],
        })
        .onConflictDoNothing();
      for (const s of scenarioContent)
        await tx
          .insert(strategyRules)
          .values({
            id: versionId + "-" + s.id,
            versionId,
            scenarioId: String(s.id),
            eligibility: {},
            exclusions: {},
          })
          .onConflictDoNothing();
    }
  });
}
seed()
  .finally(() => pool.end())
  .catch(() => {
    console.error("Database seed failed");
    process.exitCode = 1;
  });
