import { describe, expect, test } from "vitest";
import { applyProfile, EMPTY_PROFILE, normalizeProfile, profileFromPayload, sameProfile, type Profile } from "./profile";
import { WizardPayloadSchema } from "../types/wizardPayload";

const profile: Profile = { author: "Pat Engineer", who: "I'm a network engineer.", skills: "I am an advanced software developer." };

describe("applyProfile", () => {
  test("fills empty author / who / skills and reports the paths", () => {
    const { payload, filled } = applyProfile(WizardPayloadSchema.parse({}), profile);
    expect(payload.initiative.author).toBe("Pat Engineer");
    expect(payload.my_role.who).toBe("I'm a network engineer.");
    expect(payload.my_role.skills).toBe("I am an advanced software developer.");
    expect(filled).toEqual(["initiative.author", "my_role.who", "my_role.skills"]);
  });

  test("never overwrites an answer the submission already has", () => {
    const base = WizardPayloadSchema.parse({ my_role: { who: "I'm a security engineer." } });
    const { payload, filled } = applyProfile(base, profile);
    expect(payload.my_role.who).toBe("I'm a security engineer.");
    expect(filled).not.toContain("my_role.who");
  });

  test("never touches the delivery team (per-project, stored at my_role.developer)", () => {
    const { payload } = applyProfile(WizardPayloadSchema.parse({}), profile);
    expect(payload.my_role.developer).toBe("");
  });

  test("blank profile values are skipped and the payload is returned unchanged", () => {
    const base = WizardPayloadSchema.parse({});
    const res = applyProfile(base, { author: " ", who: "", skills: "" });
    expect(res.filled).toEqual([]);
    expect(res.payload).toBe(base);
  });

  test("does not mutate the input payload", () => {
    const base = WizardPayloadSchema.parse({});
    applyProfile(base, profile);
    expect(base.my_role.who).toBe("");
    expect(base.initiative.author).toBe("");
  });
});

describe("profileFromPayload / sameProfile", () => {
  test("round-trips and compares", () => {
    const { payload } = applyProfile(WizardPayloadSchema.parse({}), profile);
    const p = profileFromPayload(payload);
    expect(sameProfile(profile, p)).toBe(true);
    expect(sameProfile(null, p)).toBe(false);
    expect(sameProfile(profile, { ...p, skills: "x" })).toBe(false);
  });
});

describe("normalizeProfile", () => {
  test("trims and applies the database length limits", () => {
    const p = normalizeProfile({ author: "  Pat  ", who: "x".repeat(250), skills: " s " });
    expect(p.author).toBe("Pat");
    expect(p.who).toHaveLength(200);
    expect(p.skills).toBe("s");
  });

  test("an untouched blank form equals the empty profile", () => {
    expect(sameProfile(EMPTY_PROFILE, normalizeProfile({ author: " ", who: "", skills: "" }))).toBe(true);
  });
});
