import { describe, expect, test } from "vitest";
import { WizardPayloadSchema } from "./wizardPayload";
import { normalizePayload } from "./normalize";

/** A trimmed legacy export shape from before problem_statement_title
 *  existed — no fixture file dependency, built inline so this test is
 *  self-contained and doesn't rely on any untracked file in the repo. */
function legacyExportFixture(): unknown {
  return {
    initiative: {
      author: "Jane Doe",
      title: "VLAN Deploy",
      description: "Automates VLAN config across the access layer.",
      category: "Configuration Changes",
      problem_statement: "Manual VLAN provisioning is slow and error-prone.",
      use_case: "An engineer runs the tool and VLANs get applied consistently.",
      workflow_description: "Pull intent, diff, push, verify.",
    },
  };
}

describe("problem_statement_title schema", () => {
  test("defaults to empty string on a fresh payload", () => {
    const fresh = WizardPayloadSchema.parse({});
    expect(fresh.initiative.problem_statement_title).toBe("");
  });

  test("old export (no problem_statement_title key) still loads cleanly", () => {
    const raw = legacyExportFixture() as { initiative: Record<string, unknown> };
    expect("problem_statement_title" in raw.initiative).toBe(false);

    const parsed = WizardPayloadSchema.parse(normalizePayload(raw));
    expect(parsed.initiative.problem_statement_title).toBe("");
    // the old free-text field must still survive untouched
    expect(parsed.initiative.problem_statement).toBe("Manual VLAN provisioning is slow and error-prone.");
  });

  test("a set title survives a full export -> import JSON round-trip", () => {
    const fresh = WizardPayloadSchema.parse({});
    fresh.initiative.problem_statement_title = "Manual VLAN provisioning is slow";
    const roundTripped = WizardPayloadSchema.parse(JSON.parse(JSON.stringify(fresh)));
    expect(roundTripped.initiative.problem_statement_title).toBe("Manual VLAN provisioning is slow");
  });

  test("enforces the 200-char max length", () => {
    const fresh = WizardPayloadSchema.parse({});
    fresh.initiative.problem_statement_title = "x".repeat(201);
    expect(() => WizardPayloadSchema.parse(fresh)).toThrow();
  });
});
