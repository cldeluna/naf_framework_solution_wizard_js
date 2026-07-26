import { describe, expect, test } from "vitest";
import { REGISTRY, missingRequired } from "./fieldRegistry";
import { WizardPayloadSchema } from "../types/wizardPayload";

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
