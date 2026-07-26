import { describe, expect, test } from "vitest";
import { INTENT_DEVELOPMENT, INTENT_PROVIDED, ORCHESTRATION_CHOICES, OBSERVABILITY_METHODS } from "./options";

describe("Intent options — commercial/open-source source + manual delivery", () => {
  test("INTENT_DEVELOPMENT includes both source options", () => {
    expect(INTENT_DEVELOPMENT).toContain("Commercial Product/System");
    expect(INTENT_DEVELOPMENT).toContain("Open Source Product/System");
  });

  test("INTENT_PROVIDED includes Manual", () => {
    expect(INTENT_PROVIDED).toContain("Manual");
  });
});

describe("Orchestration choice options — commercial vs. OSS vs. manual/in-code vs. N/A", () => {
  test("ORCHESTRATION_CHOICES has exactly the four expected values", () => {
    expect(ORCHESTRATION_CHOICES).toEqual([
      "Yes, using a commercial orchestration system/framework",
      "Yes, using an open source orchestration system/framework",
      "No, will orchestrate manually or in code",
      "Not applicable",
    ]);
  });
});

describe("Observability options — commercial/OSS tool-or-framework, no named products", () => {
  test("OBSERVABILITY_METHODS includes both commercial and open source options", () => {
    expect(OBSERVABILITY_METHODS).toContain("Commercial observability tool/framework");
    expect(OBSERVABILITY_METHODS).toContain("Open Source observability tool/framework");
  });

  test("OBSERVABILITY_METHODS includes Not applicable", () => {
    expect(OBSERVABILITY_METHODS).toContain("Not applicable");
  });
});
