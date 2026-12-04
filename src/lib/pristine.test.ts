import { describe, expect, test } from "vitest";
import { isPristineDraft } from "./pristine";
import { WizardPayloadSchema } from "../types/wizardPayload";
import { DEFAULT_MILESTONES } from "../data/options";

const fresh = () => WizardPayloadSchema.parse({});

describe("isPristineDraft", () => {
  test("a fresh payload is pristine", () => {
    expect(isPristineDraft(fresh())).toBe(true);
  });

  test("any user answer makes it not pristine", () => {
    const p = fresh();
    p.initiative.title = "VLAN rollout";
    expect(isPristineDraft(p)).toBe(false);
  });

  test("profile pre-fills are ignored, but only for the paths that were pre-filled", () => {
    const p = fresh();
    p.my_role.who = "I'm a network engineer.";
    expect(isPristineDraft(p, ["my_role.who"])).toBe(true);
    expect(isPristineDraft(p)).toBe(false);
  });

  test("the auto-seeded default milestones (with dates) are ignored", () => {
    const p = fresh();
    p.timeline.start_date = "2026-12-04";
    p.timeline.total_business_days = 40;
    p.timeline.projected_completion = "2027-01-29";
    p.timeline.items = DEFAULT_MILESTONES.map((m) => ({ ...m, start: "2026-12-04", end: "2026-12-10", notes: "" }));
    expect(isPristineDraft(p)).toBe(true);
  });

  test("an edited milestone is content", () => {
    const p = fresh();
    p.timeline.items = DEFAULT_MILESTONES.map((m) => ({ ...m, start: "", end: "", notes: "" }));
    p.timeline.items[0].duration_bd = 3;
    expect(isPristineDraft(p)).toBe(false);
  });

  test("does not mutate its input", () => {
    const p = fresh();
    p.my_role.who = "x";
    isPristineDraft(p, ["my_role.who"]);
    expect(p.my_role.who).toBe("x");
  });
});
