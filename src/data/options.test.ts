import { describe, expect, test } from "vitest";
import { INTENT_DEVELOPMENT, INTENT_PROVIDED } from "./options";

describe("Intent options — commercial/open-source source + manual delivery", () => {
  test("INTENT_DEVELOPMENT includes both source options", () => {
    expect(INTENT_DEVELOPMENT).toContain("Commercial Product/System");
    expect(INTENT_DEVELOPMENT).toContain("Open Source Product/System");
  });

  test("INTENT_PROVIDED includes Manual", () => {
    expect(INTENT_PROVIDED).toContain("Manual");
  });
});
