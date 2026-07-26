import { describe, expect, test } from "vitest";
import { isSectionComplete } from "./completion";
import { WizardPayloadSchema } from "../types/wizardPayload";
import type { WizardPayload } from "../types/wizardPayload";

/** Fills every OTHER required field on the problem_statement piece, so
 *  isSectionComplete's result isolates the title/detail OR-logic being
 *  tested rather than tripping on unrelated missing-required fields. */
function baseFramePayload(): WizardPayload {
  const p = WizardPayloadSchema.parse({});
  p.initiative.author = "Jane Doe";
  p.initiative.title = "VLAN Deploy";
  p.initiative.description = "Automates VLAN config across the access layer.";
  p.initiative.category = "Configuration Changes";
  p.initiative.use_case = "An engineer runs the tool and VLANs get applied consistently.";
  p.initiative.workflow_description = "Pull intent, diff, push, verify.";
  return p;
}

describe("problem_statement section completion", () => {
  test("incomplete when neither title nor detail is set (title still default)", () => {
    const p = baseFramePayload();
    expect(isSectionComplete(p, "problem_statement")).toBe(false);
  });

  test("complete once problem_statement_title is set, even with no detail text", () => {
    const p = baseFramePayload();
    p.initiative.problem_statement_title = "Manual VLAN provisioning is slow";
    expect(isSectionComplete(p, "problem_statement")).toBe(true);
  });

  test("filling only the legacy detail text is NOT enough on its own anymore", () => {
    // Regression guard for the tier swap: problem_statement (detail) alone
    // used to satisfy this section; it's optional now, so without the
    // required problem_statement_title the section must stay incomplete.
    const p = baseFramePayload();
    p.initiative.problem_statement = "Extra narrative detail, but no title picked.";
    expect(isSectionComplete(p, "problem_statement")).toBe(false);
  });
});

describe("presentation section completion (OR-tightening regression guard)", () => {
  test("filling only tools (not users) no longer completes the section", () => {
    // Before FR-21, presentation had no required fields, so hasMeaningfulContent's
    // `any(users) || any(tools)` alone decided completion — tools-only was enough.
    // Now presentation_users is required, so tools-only must stay incomplete.
    const p = WizardPayloadSchema.parse({});
    p.presentation.selections.tools = ["Python"];
    expect(isSectionComplete(p, "presentation")).toBe(false);
  });

  test("filling users completes the section", () => {
    const p = WizardPayloadSchema.parse({});
    p.presentation.selections.users = ["Network Engineers"];
    expect(isSectionComplete(p, "presentation")).toBe(true);
  });
});
