import { describe, expect, test } from "vitest";
import { INTENT_DEVELOPMENT, INTENT_PROVIDED, ORCHESTRATION_CHOICES, OBSERVABILITY_METHODS, EXECUTOR_METHODS, COLLECTOR_METHODS } from "./options";
import * as OPT from "./options";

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

describe("Executor options — commercial/OSS tool-or-framework, no named products", () => {
  test("EXECUTOR_METHODS has exactly the four expected values", () => {
    expect(EXECUTOR_METHODS).toEqual([
      "Commercial execution tool/framework",
      "Open Source execution tool/framework",
      "Custom Python scripts",
      "Not applicable",
    ]);
  });

  test("EXECUTOR_METHODS names no specific vendor products", () => {
    for (const opt of EXECUTOR_METHODS) {
      expect(opt).not.toMatch(/Cisco|Arista|Netmiko|Napalm|Nornir|PyATS|Ansible|Terraform/i);
    }
  });
});

describe("Collector options — Not applicable on the required field", () => {
  test("COLLECTOR_METHODS includes Not applicable", () => {
    expect(COLLECTOR_METHODS).toContain("Not applicable");
  });
});

describe("Observability options (NAF: store & analyze, not gather)", () => {
  test("retired choices are not offered but are still recognised", () => {
    for (const legacy of Object.keys(OPT.LEGACY_OBSERVABILITY_METHODS)) {
      expect(OPT.OBSERVABILITY_METHODS).not.toContain(legacy);
    }
    expect(OPT.LEGACY_OBSERVABILITY_METHODS).toHaveProperty("API call");
  });
});
