/**
 * Field-importance registry — port of field_registry.py. Single source of
 * truth for which fields are save-blocking (`required`), which appear in the
 * compact "Required only" view, and how they map into the payload.
 *
 * Tiers: required (compact view + blocks save) | recommended (compact view) |
 * optional (full view only). Mirrors the Python REGISTRY exactly.
 */
import type { WizardPayload } from "../types/wizardPayload";
import type { SectionKey } from "../data/sections";

export type Tier = "required" | "recommended" | "optional";

export interface FieldSpec {
  id: string;
  label: string;
  /** Dotted path from the payload root. */
  path: string;
  section: SectionKey;
  tier: Tier;
}

export const REGISTRY: FieldSpec[] = [
  // Problem Statement & Use Case
  { id: "author", label: "Author", path: "initiative.author", section: "problem_statement", tier: "required" },
  { id: "title", label: "Title", path: "initiative.title", section: "problem_statement", tier: "required" },
  { id: "category", label: "Category", path: "initiative.category", section: "problem_statement", tier: "required" },
  { id: "problem_statement", label: "Problem Statement", path: "initiative.problem_statement", section: "problem_statement", tier: "required" },
  // Retired from the form 2026-12-04 — no longer asked, kept in the payload
  // so older submissions load unchanged: initiative.description (Abstract),
  // initiative.itil_category, initiative.problem_statement_title.
  { id: "use_case", label: "Use Case — how are you solving the problem?", path: "initiative.use_case", section: "problem_statement", tier: "required" },
  { id: "workflow_description", label: "Workflow Narrative", path: "initiative.workflow_description", section: "problem_statement", tier: "required" },
  // Stakeholders (My Role lives on this piece)
  { id: "my_role_who", label: "Who's filling out this wizard?", path: "my_role.who", section: "stakeholders", tier: "required" },
  { id: "my_role_skills", label: "What best describes your technical skills?", path: "my_role.skills", section: "stakeholders", tier: "required" },
  { id: "stakeholders_technical", label: "Technical Stakeholders", path: "stakeholders.choices.Technical Stakeholders", section: "stakeholders", tier: "recommended" },
  { id: "stakeholders_business", label: "Business and Leadership Stakeholders", path: "stakeholders.choices.Business and Leadership Stakeholders", section: "stakeholders", tier: "recommended" },
  // Staffing & Timeline
  { id: "build_buy", label: "Software source (build vs. buy)", path: "timeline.build_buy", section: "staffing_timeline", tier: "required" },
  // Delivery team is asked on Staffing but stored at the legacy my_role.developer path (backward compat).
  { id: "my_role_developer", label: "Delivery team — who will build it?", path: "my_role.developer", section: "staffing_timeline", tier: "required" },
  { id: "staffing_plan", label: "Staffing plan", path: "timeline.staffing_plan_md", section: "staffing_timeline", tier: "required" },
  // Dependencies
  { id: "dependencies_narrative", label: "Dependencies & external interfaces narrative", path: "dependencies_narrative", section: "dependencies", tier: "required" },
  // Presentation
  { id: "presentation_users", label: "Intended users", path: "presentation.selections.users", section: "presentation", tier: "required" },
  // Intent
  { id: "intent_development", label: "How will Intent be developed?", path: "intent.selections.development", section: "intent", tier: "required" },
  // Observability
  { id: "observability_methods", label: "What will store and analyze the network's actual state?", path: "observability.selections.methods", section: "observability", tier: "required" },
  { id: "observability_go_no_go", label: "What checks show whether it's safe to proceed and whether the change worked?", path: "observability.selections.go_no_go_text", section: "observability", tier: "recommended" },
  // Orchestration
  { id: "orchestration_choice", label: "Will the solution utilize formal orchestration or an orchestration system?", path: "orchestration.selections.choice", section: "orchestration", tier: "required" },
  { id: "orchestration_details", label: "Describe how the workflow is coordinated", path: "orchestration.selections.details", section: "orchestration", tier: "recommended" },
  // Collector
  { id: "collector_methods", label: "Collection methods (protocols/APIs)", path: "collector.selections.methods", section: "collector", tier: "required" },
  // Executor
  { id: "executor_methods", label: "How will your solution execute change?", path: "executor.selections.methods", section: "executor", tier: "required" },
];

function resolve(payload: WizardPayload, path: string): unknown {
  let cur: unknown = payload;
  for (const part of path.split(".")) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function isEmpty(v: unknown): boolean {
  return String(v ?? "").trim() === "";
}

/** Save-blocking specs, optionally scoped to one section. */
export function requiredSpecs(section?: SectionKey): FieldSpec[] {
  return REGISTRY.filter((s) => s.tier === "required" && (!section || s.section === section));
}

/** Required fields currently missing/empty in the payload. */
export function missingRequired(payload: WizardPayload, section?: SectionKey): FieldSpec[] {
  return requiredSpecs(section).filter((s) => isEmpty(resolve(payload, s.path)));
}

/**
 * Save-strict gate (mirror of WizardPayload.validate_for_save): returns the
 * list of missing required fields; empty list = OK to persist to the catalog.
 * File export (JSON/ZIP) intentionally does NOT use this gate.
 */
export function validateForSave(payload: WizardPayload): FieldSpec[] {
  return missingRequired(payload);
}

/** True when a section has any compact-view (required/recommended) fields. */
export function sectionHasCompact(section: SectionKey): boolean {
  return REGISTRY.some((s) => s.section === section && s.tier !== "optional");
}
