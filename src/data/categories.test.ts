import { describe, expect, test } from "vitest";
import {
  NAF_CATEGORIES, NAF_CATEGORY_DEFINITIONS, NAF_CATEGORY_COLORS, LEGACY_CATEGORY_MAP,
  CATEGORY_TREE, ITIL_CATEGORIES, LEGACY_ITIL_ALIASES, LEGACY_LEAF_PARENT, categoryOf,
} from "./options";

describe("streamlined categories", () => {
  test("8 categories, each with a definition and a color", () => {
    expect(NAF_CATEGORIES).toHaveLength(8);
    for (const c of NAF_CATEGORIES) {
      expect(NAF_CATEGORY_DEFINITIONS[c]).toBeTruthy();
      expect(NAF_CATEGORY_COLORS[c]).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  test("every value an earlier version could save maps to a current category", () => {
    const legacy = [
      ...Object.values(CATEGORY_TREE).flat(),
      ...ITIL_CATEGORIES,
      ...Object.keys(LEGACY_ITIL_ALIASES),
      ...Object.keys(LEGACY_LEAF_PARENT),
    ];
    const unmapped = legacy.filter((v) => !LEGACY_CATEGORY_MAP[v]);
    expect(unmapped).toEqual([]);
    for (const v of Object.values(LEGACY_CATEGORY_MAP)) expect(NAF_CATEGORIES).toContain(v);
  });

  test("categoryOf: current value, legacy value, ITIL fallback, unknown", () => {
    expect(categoryOf("Security & Access")).toBe("Security & Access");
    expect(categoryOf("Configuration Drift Detection")).toBe("Validation & Compliance");
    // legacy rows whose category was promoted to itil_category on load
    expect(categoryOf("", "Incident Management")).toBe("Troubleshooting & Incident Response");
    expect(categoryOf("Some old free text", "")).toBe("");
    expect(categoryOf(null)).toBe("");
  });
});
