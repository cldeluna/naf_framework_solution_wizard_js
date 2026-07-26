import { describe, expect, test } from "vitest";
import { REGISTRY, missingRequired } from "./fieldRegistry";
import { WizardPayloadSchema } from "../types/wizardPayload";
import { ALL_SECTIONS } from "../data/sections";

describe("REGISTRY / section-key consistency", () => {
  test("every REGISTRY entry's section has a matching ALL_SECTIONS key", () => {
    // Guards the Admin "Field Registry" view (grouped by ALL_SECTIONS):
    // a typo'd or renamed section key here would silently drop that field
    // from the grouped table (and from the puzzle) with nothing to flag it.
    const sectionKeys = new Set(ALL_SECTIONS.map((s) => s.key));
    const orphaned = REGISTRY.filter((f) => !sectionKeys.has(f.section));
    expect(orphaned.map((f) => f.id)).toEqual([]);
  });
});

describe("problem statement field tiers", () => {
  test("problem_statement_title is required; problem_statement is optional", () => {
    const title = REGISTRY.find((s) => s.id === "problem_statement_title");
    const detail = REGISTRY.find((s) => s.id === "problem_statement");
    expect(title?.tier).toBe("required");
    expect(detail?.tier).toBe("optional");
  });

  test("missingRequired flags an empty title, ignores an empty detail field", () => {
    const payload = WizardPayloadSchema.parse({});
    const missingIds = missingRequired(payload, "problem_statement").map((s) => s.id);
    expect(missingIds).toContain("problem_statement_title");
    expect(missingIds).not.toContain("problem_statement");
  });

  test("filling the title clears it from missingRequired", () => {
    const payload = WizardPayloadSchema.parse({});
    payload.initiative.problem_statement_title = "Manual VLAN provisioning is slow";
    const missingIds = missingRequired(payload, "problem_statement").map((s) => s.id);
    expect(missingIds).not.toContain("problem_statement_title");
  });
});
