import { describe, expect, it } from "vitest";
import { canManage, canWrite } from "../lib/authorization";
import { overlaps, weeklyOccurrences } from "../lib/scheduling";
import {
  selectStrategies,
  type Answers,
  type Strategy,
} from "../lib/strategy-engine";
describe("scheduling", () => {
  it("preserves local time across daylight saving changes", () => {
    const d = weeklyOccurrences(
      "2026-03-01T14:00:00Z",
      "2026-03-01T15:00:00Z",
      "America/New_York",
      2,
    );
    expect(d[1].start.toISOString()).toBe("2026-03-08T13:00:00.000Z");
  });
  it("allows adjacent shifts", () =>
    expect(
      overlaps(
        { start: new Date(0), end: new Date(10) },
        { start: new Date(10), end: new Date(20) },
      ),
    ).toBe(false));
  it("restricts viewer and caregiver permissions", () => {
    expect(canWrite("viewer")).toBe(false);
    expect(canManage("caregiver")).toBe(false);
    expect(canManage("coordinator")).toBe(true);
  });
});
describe("published guidance", () => {
  const answers: Answers = {
    urgent: false,
    scenario: "2",
    context: "quiet",
    need: "Not sure",
    tried: "Not sure",
    excluded: [],
    unsuccessful: [],
    helpful: [],
  };
  const strategy: Strategy = {
    id: "listen",
    version: 1,
    scenarioIds: ["2"],
    steps: ["Listen"],
    sourceIds: ["nia"],
    status: "published",
    exclusions: [],
    contexts: ["quiet"],
  };
  it("prioritizes safety", () =>
    expect(
      selectStrategies({ ...answers, urgent: true }, [strategy]).kind,
    ).toBe("urgent"));
  it("never selects drafts or excluded strategies", () => {
    expect(
      selectStrategies(answers, [{ ...strategy, status: "draft" }]).kind,
    ).toBe("uncertain");
    expect(
      selectStrategies({ ...answers, excluded: ["listen"] }, [strategy]).kind,
    ).toBe("uncertain");
  });
  it("does not fall back to an older published version", () =>
    expect(
      selectStrategies(answers, [
        strategy,
        { ...strategy, version: 2, scenarioIds: ["1"] },
      ]).kind,
    ).toBe("uncertain"));
  it("does not force a match for unknown scenarios", () =>
    expect(
      selectStrategies({ ...answers, scenario: null }, [strategy]).kind,
    ).toBe("uncertain"));
});
