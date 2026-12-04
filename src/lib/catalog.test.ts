import { afterEach, describe, expect, test, vi } from "vitest";

// Shared fake Supabase client, declared via vi.hoisted so it exists before
// vi.mock's factory runs (vi.mock calls are hoisted above regular imports).
const { fakeSupabase, nextResolution, calls } = vi.hoisted(() => {
  const calls: { table: string; method: string; args: unknown[] }[] = [];
  const nextResolution: { value: { data: unknown; error: unknown } } = {
    value: { data: null, error: null },
  };

  function makeBuilder(table: string) {
    const builder: Record<string, unknown> = {};
    for (const method of ["select", "update", "delete", "insert", "eq", "order", "limit"]) {
      builder[method] = (...args: unknown[]) => {
        calls.push({ table, method, args });
        return builder;
      };
    }
    // Every chain in catalog.ts is awaited directly (no terminal .single()
    // for update/delete) — making the builder itself thenable covers that,
    // while maybeSingle/single cover the read paths that use them.
    builder.maybeSingle = () => Promise.resolve(nextResolution.value);
    builder.single = () => Promise.resolve(nextResolution.value);
    builder.then = (resolve: (v: unknown) => unknown) => resolve(nextResolution.value);
    return builder;
  }

  const fakeSupabase = {
    from: (table: string) => makeBuilder(table),
    rpc: (fn: string, args: unknown) => {
      calls.push({ table: "__rpc__", method: fn, args: [args] });
      return Promise.resolve(nextResolution.value);
    },
  };

  return { fakeSupabase, nextResolution, calls };
});

vi.mock("../lib/supabase", () => ({
  supabase: fakeSupabase,
  isSupabaseConfigured: true,
}));

const {
  findOrCreateProblemStatementId, renameProblemStatement, deleteProblemStatement,
  mergeProblemStatements, listAllProblemStatements, listProblemStatementTitles,
  initiativeHash, authorMatch,
} = await import("./catalog");
const { WizardPayloadSchema } = await import("../types/wizardPayload");

afterEach(() => {
  calls.length = 0;
  nextResolution.value = { data: null, error: null };
});

describe("findOrCreateProblemStatementId", () => {
  test("blank title short-circuits without calling the RPC", async () => {
    const id = await findOrCreateProblemStatementId("   ");
    expect(id).toBeNull();
    expect(calls).toHaveLength(0);
  });

  test("calls the RPC with the title and returns the resolved id", async () => {
    nextResolution.value = { data: "ps-123", error: null };
    const id = await findOrCreateProblemStatementId("Manual VLAN provisioning is slow");
    expect(id).toBe("ps-123");
    expect(calls).toEqual([
      { table: "__rpc__", method: "get_or_create_problem_statement", args: [{ p_title: "Manual VLAN provisioning is slow" }] },
    ]);
  });

  test("throws on RPC error", async () => {
    nextResolution.value = { data: null, error: new Error("boom") };
    await expect(findOrCreateProblemStatementId("Foo")).rejects.toThrow("boom");
  });
});

describe("renameProblemStatement / deleteProblemStatement", () => {
  test("rename updates the title by id", async () => {
    await renameProblemStatement("ps-1", "New Title");
    expect(calls).toEqual([
      { table: "problem_statements", method: "update", args: [{ title: "New Title" }] },
      { table: "problem_statements", method: "eq", args: ["id", "ps-1"] },
    ]);
  });

  test("delete removes by id", async () => {
    await deleteProblemStatement("ps-1");
    expect(calls).toEqual([
      { table: "problem_statements", method: "delete", args: [] },
      { table: "problem_statements", method: "eq", args: ["id", "ps-1"] },
    ]);
  });

  test("rename throws on error", async () => {
    nextResolution.value = { data: null, error: new Error("denied") };
    await expect(renameProblemStatement("ps-1", "x")).rejects.toThrow("denied");
  });
});

describe("mergeProblemStatements", () => {
  test("refuses to merge a problem statement into itself, with no DB calls", async () => {
    await expect(mergeProblemStatements("ps-1", "ps-1")).rejects.toThrow(/itself/);
    expect(calls).toHaveLength(0);
  });

  test("reassigns initiatives from source to target, then deletes the source row", async () => {
    await mergeProblemStatements("ps-source", "ps-target");
    expect(calls).toEqual([
      { table: "initiatives", method: "update", args: [{ problem_statement_id: "ps-target" }] },
      { table: "initiatives", method: "eq", args: ["problem_statement_id", "ps-source"] },
      { table: "problem_statements", method: "delete", args: [] },
      { table: "problem_statements", method: "eq", args: ["id", "ps-source"] },
    ]);
  });
});

describe("listing", () => {
  test("listAllProblemStatements maps id/title/usage_count -> id/title/count", async () => {
    nextResolution.value = {
      data: [{ id: "ps-1", title: "Manual VLAN provisioning is slow", usage_count: 3 }],
      error: null,
    };
    const rows = await listAllProblemStatements();
    expect(rows).toEqual([{ id: "ps-1", title: "Manual VLAN provisioning is slow", count: 3 }]);
  });

  test("listProblemStatementTitles degrades to [] on a query error rather than throwing", async () => {
    nextResolution.value = { data: null, error: new Error("network blip") };
    await expect(listProblemStatementTitles()).resolves.toEqual([]);
  });
});

describe("initiativeHash", () => {
  test("changes when only problem_statement_title differs", async () => {
    const base = WizardPayloadSchema.parse({});
    const a = { ...base, initiative: { ...base.initiative, problem_statement_title: "Title A" } };
    const b = { ...base, initiative: { ...base.initiative, problem_statement_title: "Title B" } };
    expect(await initiativeHash(a)).not.toBe(await initiativeHash(b));
  });
});

describe("authorMatch", () => {
  const row = (author: string | null, submitter_name: string | null, submitter_email: string | null) =>
    ({ author, submitter_name, submitter_email });

  test("matches the Google name ignoring case and extra spaces", () => {
    expect(authorMatch(row("  claudia  DE luna ", "Claudia de Luna", "c@example.com")).matches).toBe(true);
  });

  test("matches the sign-in email", () => {
    expect(authorMatch(row("c@example.com", "Claudia de Luna", "C@Example.com")).reason).toBe("Matches the sign-in email");
  });

  test("explains when only the email was stored as the name", () => {
    const m = authorMatch(row("Claudia de Luna", "c@example.com", "c@example.com"));
    expect(m.matches).toBe(false);
    expect(m.reason).toMatch(/no name/);
  });

  test("team names and blanks do not match", () => {
    expect(authorMatch(row("Network Team", "Claudia de Luna", "c@example.com")).matches).toBe(false);
    expect(authorMatch(row("", "Claudia de Luna", "c@example.com")).reason).toBe("No Author entered");
  });
});
