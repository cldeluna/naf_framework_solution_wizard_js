import formsSource from "../components/forms.tsx?raw";
import { describe, expect, test } from "vitest";
import { REGISTRY, missingRequired } from "./fieldRegistry";
import { WizardPayloadSchema } from "../types/wizardPayload";
import { ALL_SECTIONS } from "../data/sections";
import { normalizePayload } from "../types/normalize";
import { BUILD_BUY_OPTIONS, COMPACT_STAKEHOLDER_CATEGORIES, STAKEHOLDER_CATALOG } from "../data/options";

describe("inner framework block tiers", () => {
  test("one primary field per block is required", () => {
    const requiredIds = REGISTRY.filter((s) => s.tier === "required").map((s) => s.id);
    expect(requiredIds).toEqual(
      expect.arrayContaining([
        "presentation_users", "intent_development", "observability_methods",
        "orchestration_choice", "collector_methods", "executor_methods",
      ]),
    );
  });

  test("the two companion sentence fields are recommended, not required", () => {
    const goNoGo = REGISTRY.find((s) => s.id === "observability_go_no_go");
    const orchDetails = REGISTRY.find((s) => s.id === "orchestration_details");
    expect(goNoGo?.tier).toBe("recommended");
    expect(orchDetails?.tier).toBe("recommended");
  });

  test("recommended-tier fields don't block missingRequired", () => {
    const payload = WizardPayloadSchema.parse({});
    const missingIds = missingRequired(payload, "observability").map((s) => s.id);
    expect(missingIds).toContain("observability_methods");
    expect(missingIds).not.toContain("observability_go_no_go");
  });
});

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

describe("problem statement field tiers (streamlined 2026-12-04)", () => {
  test("free-text problem_statement and category are required", () => {
    expect(REGISTRY.find((s) => s.id === "problem_statement")?.tier).toBe("required");
    expect(REGISTRY.find((s) => s.id === "category")?.tier).toBe("required");
  });

  test("retired fields are no longer in the registry, so they never block save", () => {
    for (const id of ["problem_statement_title", "description", "itil_category"]) {
      expect(REGISTRY.find((s) => s.id === id)).toBeUndefined();
    }
    const missingIds = missingRequired(WizardPayloadSchema.parse({}), "problem_statement").map((s) => s.id);
    expect(missingIds).toContain("problem_statement");
    expect(missingIds).not.toContain("problem_statement_title");
    expect(missingIds).not.toContain("description");
  });

  test("filling the problem statement clears it from missingRequired", () => {
    const payload = WizardPayloadSchema.parse({});
    payload.initiative.problem_statement = "VLAN changes take 2–3 days and cause outages.";
    const missingIds = missingRequired(payload, "problem_statement").map((s) => s.id);
    expect(missingIds).not.toContain("problem_statement");
  });
});

describe("software source vs. delivery team (backward compatible)", () => {
  test("delivery team is asked on Staffing but keeps its legacy storage path", () => {
    const dev = REGISTRY.find((s) => s.id === "my_role_developer");
    expect(dev?.section).toBe("staffing_timeline");
    expect(dev?.path).toBe("my_role.developer");
    expect(REGISTRY.find((s) => s.id === "build_buy")?.path).toBe("timeline.build_buy");
  });

  test("legacy values still load unchanged and satisfy the required check", () => {
    const payload = WizardPayloadSchema.parse({
      my_role: { developer: "We will have outside experts build it, but I'll provide technical oversight." },
      timeline: { build_buy: "Build In-House" },
    });
    expect(payload.my_role.developer).toBe("We will have outside experts build it, but I'll provide technical oversight.");
    expect(payload.timeline.build_buy).toBe("Build In-House");
    const missingIds = missingRequired(payload, "staffing_timeline").map((s) => s.id);
    expect(missingIds).not.toContain("my_role_developer");
    expect(missingIds).not.toContain("build_buy");
  });

  test("every accepted build_buy value (incl. legacy) fits the schema and loads", () => {
    for (const v of BUILD_BUY_OPTIONS) {
      const r = WizardPayloadSchema.safeParse(normalizePayload({ timeline: { build_buy: v } }));
      expect(r.success, v).toBe(true);
      if (r.success) expect(r.data.timeline.build_buy).toBe(v);
    }
  });
});

describe("stakeholders in compact view", () => {
  test("two stakeholder groups are recommended and match catalog categories", () => {
    const ids = REGISTRY.filter((s) => s.section === "stakeholders" && s.tier === "recommended");
    expect(ids.map((s) => s.id)).toEqual(["stakeholders_technical", "stakeholders_business"]);
    for (const cat of COMPACT_STAKEHOLDER_CATEGORIES) {
      expect(Object.keys(STAKEHOLDER_CATALOG)).toContain(cat);
      expect(ids.map((s) => s.path)).toContain(`stakeholders.choices.${cat}`);
    }
  });

  test("empty stakeholder groups never block save", () => {
    const payload = WizardPayloadSchema.parse({});
    const missingIds = missingRequired(payload, "stakeholders").map((s) => s.id);
    expect(missingIds).not.toContain("stakeholders_technical");
    expect(missingIds).not.toContain("stakeholders_business");
  });
});

describe("registry labels match the form", () => {
  // The panel's "Required for catalog save" note lists these labels, so each
  // must be the question users actually see (a Field label in forms.tsx, or a
  // stakeholder group heading).
  const forms: string = formsSource;
  test.each(REGISTRY.map((s) => [s.id, s.label] as const))("%s → %s", (_id, label) => {
    const onForm = forms.includes(`label="${label}`) || label in STAKEHOLDER_CATALOG;
    expect(onForm).toBe(true);
  });
});
