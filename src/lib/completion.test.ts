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
  p.initiative.category = "Configuration & Provisioning";
  p.initiative.use_case = "An engineer runs the tool and VLANs get applied consistently.";
  p.initiative.workflow_description = "Pull intent, diff, push, verify.";
  return p;
}

describe("problem_statement section completion", () => {
  test("incomplete without a problem statement", () => {
    const p = baseFramePayload();
    expect(isSectionComplete(p, "problem_statement")).toBe(false);
  });

  test("complete once the free-text problem statement is filled", () => {
    const p = baseFramePayload();
    p.initiative.problem_statement = "VLAN changes take 2–3 days and cause ~1 outage a quarter.";
    expect(isSectionComplete(p, "problem_statement")).toBe(true);
  });

  test("an older submission's shared title alone no longer satisfies it", () => {
    const p = baseFramePayload();
    p.initiative.problem_statement_title = "Manual VLAN provisioning is slow";
    expect(isSectionComplete(p, "problem_statement")).toBe(false);
  });

  test("Abstract (description) is no longer required", () => {
    const p = baseFramePayload();
    p.initiative.description = "";
    p.initiative.problem_statement = "VLAN changes take 2–3 days.";
    expect(isSectionComplete(p, "problem_statement")).toBe(true);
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

describe("stakeholders section completion", () => {
  function withMyRole(): WizardPayload {
    const p = WizardPayloadSchema.parse({});
    p.my_role.who = "I'm a network engineer.";
    p.my_role.skills = "I am an advanced software developer.";
    return p;
  }

  test("My Role alone (e.g. pre-filled from a profile) does not complete the piece", () => {
    expect(isSectionComplete(withMyRole(), "stakeholders")).toBe(false);
  });

  test("complete once My Role is filled and a stakeholder is chosen", () => {
    const p = withMyRole();
    p.stakeholders.choices["Technical Stakeholders"] = ["Network Engineering team"];
    expect(isSectionComplete(p, "stakeholders")).toBe(true);
  });

  test("stakeholders without My Role is still incomplete (required fields)", () => {
    const p = WizardPayloadSchema.parse({});
    p.stakeholders.other = "Change advisory board";
    expect(isSectionComplete(p, "stakeholders")).toBe(false);
  });
});
