export type Observation = { date: string; outcome: string; strategy: string };
export function summarize(observations: Observation[]) {
  const times = Array.from({ length: 4 }, (_, i) => ({
    label: ["Night", "Morning", "Afternoon", "Evening"][i],
    count: 0,
  }));
  const days = new Map<string, number>(),
    outcomes = new Map<string, number>(),
    strategies = new Map<string, number>();
  for (const e of observations) {
    const d = new Date(e.date);
    if (Number.isNaN(d.getTime())) continue;
    const day = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
    days.set(day, (days.get(day) || 0) + 1);
    times[Math.floor(d.getHours() / 6)].count++;
    outcomes.set(e.outcome, (outcomes.get(e.outcome) || 0) + 1);
    if (e.strategy)
      strategies.set(e.strategy, (strategies.get(e.strategy) || 0) + 1);
  }
  const timeline = [...days]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, count]) => ({ label, count }));
  return {
    sample: timeline.reduce((n, d) => n + d.count, 0),
    start: timeline[0]?.label,
    end: timeline.at(-1)?.label,
    timeline,
    times,
    outcomes: [...outcomes].map(([label, count]) => ({ label, count })),
    strategies: [...strategies].map(([label, count]) => ({ label, count })),
  };
}
