import { describe, expect, test, vi } from "vitest";

// Separate file (rather than mutating catalog.test.ts's mock) because this
// needs `supabase` to be null for the whole module — JSON-only mode, no
// Supabase env vars configured.
vi.mock("../lib/supabase", () => ({
  supabase: null,
  isSupabaseConfigured: false,
}));

const { listProblemStatementTitles, findOrCreateProblemStatementId } = await import("./catalog");

describe("problem statement functions in JSON-only mode (no Supabase configured)", () => {
  test("listProblemStatementTitles degrades to [] instead of throwing", async () => {
    await expect(listProblemStatementTitles()).resolves.toEqual([]);
  });

  test("findOrCreateProblemStatementId still short-circuits a blank title before touching db()", async () => {
    await expect(findOrCreateProblemStatementId("")).resolves.toBeNull();
  });
});
