export type Strategy = {
  id: string;
  version: number;
  scenarioIds: string[];
  steps: string[];
  sourceIds: string[];
  status: string;
  exclusions: string[];
  contexts: string[];
};
export type Answers = {
  urgent: boolean;
  scenario: string | null;
  context: string;
  need: string;
  tried: string;
  excluded: string[];
  unsuccessful: string[];
  helpful: string[];
};
export function selectStrategies(answers: Answers, content: Strategy[]) {
  if (answers.urgent) return { kind: "urgent" as const };
  const latest = new Map<string, Strategy>();
  for (const s of content.filter((s) => s.status === "published")) {
    const old = latest.get(s.id);
    if (!old || s.version > old.version)
      latest.set(s.id, { ...s, scenarioIds: [...s.scenarioIds] });
    else if (s.version === old.version)
      old.scenarioIds = [...new Set([...old.scenarioIds, ...s.scenarioIds])];
  }
  const eligible = [...latest.values()].filter(
    (s) =>
      s.steps.length > 0 &&
      s.sourceIds.length > 0 &&
      answers.scenario !== null &&
      s.scenarioIds.includes(answers.scenario) &&
      !answers.excluded.includes(s.id) &&
      !answers.unsuccessful.includes(s.id) &&
      !s.exclusions.includes(answers.need) &&
      !s.exclusions.includes(answers.tried),
  );
  const ranked = eligible.sort(
    (a, b) =>
      Number(b.contexts.includes(answers.context)) -
        Number(a.contexts.includes(answers.context)) ||
      Number(answers.helpful.includes(b.id)) -
        Number(answers.helpful.includes(a.id)) ||
      a.id.localeCompare(b.id),
  );
  return ranked.length
    ? {
        kind: "options" as const,
        primary: ranked[0],
        alternative: ranked[1] || null,
      }
    : { kind: "uncertain" as const };
}
