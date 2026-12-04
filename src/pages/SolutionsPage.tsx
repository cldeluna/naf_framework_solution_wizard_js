/**
 * Solutions catalog (SPEC FR-9/FR-10) — card grid, zero-click browsing:
 * every initiative is a summary card with its solutions and Load buttons
 * inline. Search + category filter on top. Owner CRUD and admin
 * controls surface directly on the cards (RLS enforces server-side).
 */
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useWizard } from "../state/store";
import { useProfile } from "../state/profile";
import { navigate } from "../lib/router";
import { NAF_CATEGORIES, NAF_CATEGORY_COLORS, categoryOf, type NafCategory } from "../data/options";
import {
  listCatalog, listTeaserCatalog, loadWizardFromSolution, deleteSolution,
  deleteInitiativeWithSolutions, isCurrentUserAdmin, visibleContact,
  type InitiativeRow, type SolutionRow,
  type TeaserInitiativeRow, type TeaserSolutionRow,
} from "../lib/catalog";

const UNCATEGORIZED = "Uncategorized";
type CatRow = { category: string | null; itil_category?: string | null };

/** Effective current category for any row (older rows map via LEGACY_CATEGORY_MAP). */
const catOf = (ini: CatRow): NafCategory | typeof UNCATEGORIZED =>
  categoryOf(ini.category, ini.itil_category) || UNCATEGORIZED;
const accentFor = (cat: string) => NAF_CATEGORY_COLORS[cat as NafCategory] ?? "#4a5560";

function countByCategory(rows: CatRow[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const r of rows) counts[catOf(r)] = (counts[catOf(r)] ?? 0) + 1;
  return counts;
}

/** Card summary: the problem statement (older rows: their abstract or shared title). */
function summaryOf(ini: { problem_statement?: string | null; description?: string | null; problem_statement_title?: string | null }): string {
  const text = (ini.problem_statement || ini.description || ini.problem_statement_title || "").trim();
  return text.length > 150 ? text.slice(0, 150) + "…" : text;
}

/** Category filter: the 8 categories, plus Uncategorized only when some older row needs it. */
function CategoryFilter({ value, onChange, counts, total }: {
  value: string | null; onChange: (v: string | null) => void; counts: Record<string, number>; total: number;
}) {
  const options: string[] = [...NAF_CATEGORIES, ...(counts[UNCATEGORIZED] ? [UNCATEGORIZED] : [])];
  return (
    <select className="catalog-filter" value={value ?? ""} title="Filter by category"
            onChange={(e) => onChange(e.target.value || null)}
            style={value ? { borderColor: accentFor(value) } : undefined}>
      <option value="">All categories ({total})</option>
      {options.map((c) => <option key={c} value={c}>{c} ({counts[c] ?? 0})</option>)}
    </select>
  );
}

function CategoryChip({ category }: { category: string }) {
  const accent = accentFor(category);
  return <span className="chip static" style={{ borderColor: accent, color: accent }}>{category}</span>;
}

export default function SolutionsPage() {
  const auth = useAuth();
  const loadPayload = useWizard((s) => s.loadPayload);
  const [initiatives, setInitiatives] = useState<InitiativeRow[]>([]);
  const [solutions, setSolutions] = useState<SolutionRow[]>([]);
  const [teaserInitiatives, setTeaserInitiatives] = useState<TeaserInitiativeRow[]>([]);
  const [teaserSolutions, setTeaserSolutions] = useState<TeaserSolutionRow[]>([]);
  const [admin, setAdmin] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const refresh = () => {
    setStatus("loading");
    listCatalog()
      .then(({ initiatives, solutions }) => {
        setInitiatives(initiatives);
        setSolutions(solutions);
        setStatus("ready");
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : String(e));
        setStatus("error");
      });
  };

  useEffect(() => {
    if (auth.user) {
      refresh();
      isCurrentUserAdmin(auth.user.id).then(setAdmin);
    }
  }, [auth.user?.id]);

  useEffect(() => {
    if (auth.ready && !auth.user && auth.configured) {
      setStatus("loading");
      listTeaserCatalog()
        .then(({ initiatives, solutions }) => {
          setTeaserInitiatives(initiatives);
          setTeaserSolutions(solutions);
          setStatus("ready");
        })
        .catch((e) => {
          setError(e instanceof Error ? e.message : String(e));
          setStatus("error");
        });
    }
  }, [auth.ready, auth.user?.id]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initiatives.filter((ini) => {
      if (categoryFilter && catOf(ini) !== categoryFilter) return false;
      if (!q) return true;
      const hay = [
        ini.title, catOf(ini), ini.category, ini.problem_statement, ini.problem_statement_title,
        ini.description, ini.use_case, ini.author,
      ].map((v) => String(v ?? "").toLowerCase()).join(" ");
      return hay.includes(q);
    });
  }, [initiatives, query, categoryFilter]);
  const categoryCounts = useMemo(() => countByCategory(initiatives), [initiatives]);

  const teaserVisible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teaserInitiatives.filter((ini) => {
      if (categoryFilter && catOf(ini) !== categoryFilter) return false;
      if (!q) return true;
      return [ini.title, catOf(ini), ini.category, ini.problem_statement, ini.description, ini.problem_statement_title]
        .map((v) => String(v ?? "").toLowerCase()).join(" ").includes(q);
    });
  }, [teaserInitiatives, query, categoryFilter]);
  const teaserCategoryCounts = useMemo(() => countByCategory(teaserInitiatives), [teaserInitiatives]);

  if (!auth.configured) {
    return (
      <div className="page"><h2>Community Design Solutions</h2>
        <p className="callout warn">JSON-only mode — no database configured. Use Download/Load JSON in the wizard to share designs.</p>
      </div>
    );
  }
  if (!auth.ready) return <div className="page"><h2>Community Design Solutions</h2><p>…</p></div>;

  if (!auth.user) {
    return (
      <div className="page">
        <h2>Community Design Solutions</h2>
        <p className="callout">
          🔒 Sign in with Google (top right) to load designs into the wizard and see full details.
        </p>

        <div className="catalog-toolbar">
          <input type="text" className="catalog-search" placeholder="🔎 Search title, problem, category…"
                 value={query} onChange={(e) => setQuery(e.target.value)} />
          <CategoryFilter value={categoryFilter} onChange={setCategoryFilter}
                          counts={teaserCategoryCounts} total={teaserInitiatives.length} />
        </div>

        {status === "loading" && <p>Loading catalog…</p>}
        {status === "error" && <p className="callout warn">❌ {error}</p>}
        {status === "ready" && teaserInitiatives.length === 0 && (
          <p className="callout">The catalog is empty — sign in and be the first to share a design.</p>
        )}
        {status === "ready" && teaserInitiatives.length > 0 && teaserVisible.length === 0 && (
          <p className="callout">No matches — adjust the search or filters.</p>
        )}

        <div className="card-grid">
          {teaserVisible.map((ini) => {
            const sols = teaserSolutions.filter((s) => s.initiative_id === ini.id);
            const cat = catOf(ini);
            const summary = summaryOf(ini);
            return (
              <article key={ini.id} className="sol-card" style={{ borderTopColor: accentFor(cat) }}>
                <header>
                  <h3>{ini.title}</h3>
                  <div className="card-chips"><CategoryChip category={cat} /></div>
                </header>
                {summary && <p className="card-snippet">{summary}</p>}
                <p className="card-meta">{ini.created_at.slice(0, 10)} · {sols.length} solution{sols.length === 1 ? "" : "s"}</p>
                <div className="card-solutions">
                  {sols.map((s) => (
                    <div key={s.id} className="card-sol-row">
                      <span className="sol-name">
                        {s.name || <em>unnamed</em>}
                        {s.deployment_strategy && <span className="chip static small">{s.deployment_strategy}</span>}
                      </span>
                      <span className="sol-actions" title="Sign in to load this design">🔒</span>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  const load = async (solutionId: string) => {
    try {
      const res = await loadWizardFromSolution(solutionId);
      // Copying someone else's design: the copy is credited to you (profile
      // Author, else your Google name). Your own entries keep their Author.
      const myAuthor = useProfile.getState().profile?.author
        || String(auth.user?.user_metadata?.full_name ?? auth.user?.user_metadata?.name ?? "");
      loadPayload(res.payload, { id: res.initiativeId, ownerId: res.ownerId, myUserId: auth.user?.id, myAuthor });
      navigate("/wizard");
    } catch (e) {
      alert(`Load failed: ${e instanceof Error ? e.message : e}`);
    }
  };

  const removeSolution = async (s: SolutionRow) => {
    if (!confirm(`Delete solution "${s.name || s.id.slice(0, 8)}"? This cannot be undone.`)) return;
    try { await deleteSolution(s.id); refresh(); }
    catch (e) { alert(`Delete failed: ${e instanceof Error ? e.message : e}`); }
  };

  const removeInitiative = async (ini: InitiativeRow, count: number) => {
    if (!confirm(`Delete initiative "${ini.title}" and its ${count} solution(s)? This cannot be undone.`)) return;
    try { await deleteInitiativeWithSolutions(ini.id); refresh(); }
    catch (e) { alert(`Delete failed: ${e instanceof Error ? e.message : e}`); }
  };

  return (
    <div className="page">
      <h2>Community Design Solutions {admin && <span className="admin-badge" title="Your account has the admin role: you see submitter contact on every record and can delete any record, not just your own.">🛡 admin</span>}</h2>
      <p className="tagline">
        Community problem statements and their solution designs. <strong>Load</strong> pulls
        a design straight into the wizard — saving forks it under your account
        unless it's yours and you choose Update.
      </p>

      <div className="catalog-toolbar">
        <input type="text" className="catalog-search" placeholder="🔎 Search title, problem, category, author…"
               value={query} onChange={(e) => setQuery(e.target.value)} />
        <CategoryFilter value={categoryFilter} onChange={setCategoryFilter}
                        counts={categoryCounts} total={initiatives.length} />
        <button onClick={refresh} title="Refresh">↻</button>
      </div>

      {status === "loading" && <p>Loading catalog…</p>}
      {status === "error" && <p className="callout warn">❌ {error}</p>}
      {status === "ready" && initiatives.length === 0 && (
        <p className="callout">The catalog is empty — be the first: complete the wizard and “Save to catalog”.</p>
      )}
      {status === "ready" && initiatives.length > 0 && visible.length === 0 && (
        <p className="callout">No matches — adjust the search or filters.</p>
      )}

      <div className="card-grid">
        {visible.map((ini) => {
          const sols = solutions.filter((s) => s.initiative_id === ini.id);
          const mine = ini.owner_id === auth.user!.id;
          const contact = visibleContact(ini, admin);
          const cat = catOf(ini);
          const summary = summaryOf(ini);
          return (
            <article key={ini.id} className="sol-card" style={{ borderTopColor: accentFor(cat) }}>
              <header>
                <h3>{ini.title}{mine && <span className="mine-tag">mine</span>}</h3>
                <div className="card-chips"><CategoryChip category={cat} /></div>
              </header>
              {summary && <p className="card-snippet">{summary}</p>}
              <p className="card-meta">
                {ini.author || "—"}
                {ini.author_verified && (
                  <span className="author-verified"
                        title="This Author name matches the Google account that saved the entry. Other names (such as team names) are allowed but aren't checked.">
                    {" "}✓ matches sign-in
                  </span>
                )}
                {" · "}{ini.created_at.slice(0, 10)}
                {" · "}{sols.length} solution{sols.length === 1 ? "" : "s"}
              </p>
              {contact && (
                <p className="card-meta card-contact"
                   title={ini.contact_ok ? "The submitter chose to share their contact details with signed-in users." : "Not shared by the submitter — visible to you because you're an admin."}>
                  ✉ Contact: {contact.name && contact.name !== contact.email ? `${contact.name} · ` : ""}
                  {contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : null}
                  {!ini.contact_ok && " (admin only)"}
                </p>
              )}
              <div className="card-solutions">
                {sols.map((s) => (
                  <div key={s.id} className="card-sol-row">
                    <span className="sol-name">
                      {s.name || <em>unnamed</em>}
                      {s.deployment_strategy && <span className="chip static small">{s.deployment_strategy}</span>}
                    </span>
                    <span className="sol-actions">
                      <button onClick={() => load(s.id)}>📥 Load</button>
                      {(admin || s.owner_id === auth.user!.id) && (
                        <button className="row-del"
                                title={s.owner_id === auth.user!.id ? "Delete your solution" : "Delete (admin power — not your record)"}
                                onClick={() => removeSolution(s)}>🗑</button>
                      )}
                    </span>
                  </div>
                ))}
              </div>
              {(admin || mine) && (
                <footer className="card-footer">
                  <button className="row-del"
                          title={mine ? "Delete your initiative" : "Delete (admin power — not your record)"}
                          onClick={() => removeInitiative(ini, sols.length)}>
                    🗑 Delete initiative + solutions{!mine && admin ? " (admin)" : ""}
                  </button>
                </footer>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
