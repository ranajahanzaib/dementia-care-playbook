import { describe, expect, it } from "vitest";
import { matchStrategy, scenarioContent, scenarios } from "../lib/content";
describe("strategy selection", () => {
  it("covers all scenarios with draft provenance", () => {
    expect(scenarios).toHaveLength(12);
    expect(
      scenarioContent.every(
        (s) => s.reviewStatus === "draft" && s.questions.length === 4,
      ),
    ).toBe(true);
  });
  it("is deterministic", () => {
    expect(matchStrategy(2, "Not sure", [], [], [])).toEqual(
      matchStrategy(2, "Not sure", [], [], []),
    );
    expect(matchStrategy(2, "Not sure", [], [], [])[0].id).toBe("listen");
  });
  it("excludes unsuitable and unsuccessful options", () => {
    expect(
      matchStrategy(
        0,
        "Not sure",
        ["routine", "quiet"],
        ["listen", "choice"],
        [],
      ),
    ).toEqual([]);
  });
});
