import { expect, it } from "vitest";
import { summarize } from "../lib/analytics";
it("counts missing outcomes without treating them as helpful", () => {
  const s = summarize([
    { date: "2026-01-01T12:00:00Z", outcome: "Unsure", strategy: "" },
    { date: "invalid", outcome: "Helpful", strategy: "" },
  ]);
  expect(s.sample).toBe(1);
  expect(s.outcomes).toEqual([{ label: "Unsure", count: 1 }]);
  expect(s.strategies).toEqual([]);
});
