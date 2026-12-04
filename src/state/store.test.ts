import { describe, expect, test, vi } from "vitest";

// The store reads/writes localStorage at import time; give it an in-memory one.
const mem = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, String(v)),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
});

const { useWizard } = await import("./store");
const { applyProfile } = await import("../lib/profile");
const s = () => useWizard.getState();

describe("Author never carries over between submissions", () => {
  test("loading a file replaces the Author, even with a blank one", () => {
    s().setField("initiative.author", "Claudia de Luna");
    s().loadPayload({ initiative: { author: "Sam Okafor", title: "MTU Consistency Automation" } });
    expect(s().payload.initiative.author).toBe("Sam Okafor");
    s().loadPayload({ initiative: { title: "No author in this file" } });
    expect(s().payload.initiative.author).toBe("");
  });

  test("New submission (reset) clears every field", () => {
    s().loadPayload({ initiative: { author: "Sam Okafor", title: "X" }, my_role: { who: "I'm a network engineer." } });
    s().reset();
    expect(s().payload.initiative.author).toBe("");
    expect(s().payload.initiative.title).toBe("");
    expect(s().payload.my_role.who).toBe("");
    expect(s().draftOrigin).toBe("new");
  });

  test("profile prefill applies to new drafts only, never to a loaded file", () => {
    const profile = { author: "Claudia de Luna", who: "", skills: "" };
    s().loadPayload({ initiative: { author: "Sam Okafor" } });
    s().prefillFromProfile((p) => applyProfile(p, profile));
    expect(s().payload.initiative.author).toBe("Sam Okafor");
    s().reset();
    s().prefillFromProfile((p) => applyProfile(p, profile));
    expect(s().payload.initiative.author).toBe("Claudia de Luna");
  });
});

describe("copying someone else's catalog entry", () => {
  test("switches Author to the current user and remembers the original", () => {
    s().loadPayload({ initiative: { author: "Sam Okafor" } },
      { id: "ini-1", ownerId: "someone-else", myUserId: "me", myAuthor: "Claudia de Luna" });
    expect(s().payload.initiative.author).toBe("Claudia de Luna");
    expect(s().loadedInitiative?.copiedFromAuthor).toBe("Sam Okafor");
  });

  test("leaves Author blank when no name is available", () => {
    s().loadPayload({ initiative: { author: "Sam Okafor" } },
      { id: "ini-1", ownerId: "someone-else", myUserId: "me", myAuthor: "" });
    expect(s().payload.initiative.author).toBe("");
  });

  test("keeps the Author on your own entries", () => {
    s().loadPayload({ initiative: { author: "Network Automation Team" } },
      { id: "ini-2", ownerId: "me", myUserId: "me", myAuthor: "Claudia de Luna" });
    expect(s().payload.initiative.author).toBe("Network Automation Team");
    expect(s().loadedInitiative?.copiedFromAuthor).toBeUndefined();
  });
});
