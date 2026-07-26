/**
 * Admin console (SPEC FR-11) — gated by the `admin` role in user_roles.
 * Role management by user UID; catalog deletion lives on the Solutions page
 * (admins see delete controls on every record there).
 */
import { useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import {
  isCurrentUserAdmin, listRoles, setRole,
  listAllProblemStatements, renameProblemStatement, deleteProblemStatement,
  mergeProblemStatements, findOrCreateProblemStatementId,
  type ProblemStatementRow,
} from "../lib/catalog";

type RoleRow = { user_id: string; role: string };
const ROLES = ["viewer", "editor", "admin"] as const;

export default function AdminPage() {
  const auth = useAuth();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [roles, setRoles] = useState<RoleRow[]>([]);
  const [newUid, setNewUid] = useState("");
  const [newRole, setNewRole] = useState<(typeof ROLES)[number]>("viewer");
  const [msg, setMsg] = useState("");

  const refresh = () => listRoles().then(setRoles).catch((e) => setMsg(String(e)));

  useEffect(() => {
    if (auth.user) {
      isCurrentUserAdmin(auth.user.id).then((ok) => {
        setAdmin(ok);
        if (ok) refresh();
      });
    }
  }, [auth.user?.id]);

  if (!auth.configured) return <div className="page"><h2>Admin</h2><p className="callout warn">JSON-only mode — no database.</p></div>;
  if (!auth.ready) return <div className="page"><h2>Admin</h2><p>…</p></div>;
  if (!auth.user) return <div className="page"><h2>Admin</h2><p className="callout warn">🔒 Sign in first.</p></div>;
  if (admin === null) return <div className="page"><h2>Admin</h2><p>Checking role…</p></div>;
  if (!admin) {
    return (
      <div className="page"><h2>Admin</h2>
        <p className="callout warn">
          ⛔ Your account does not have the admin role. An existing admin can
          grant it here, or via SQL:{" "}
          <code>insert into user_roles (user_id, role) values ('&lt;uid&gt;', 'admin');</code>
        </p>
      </div>
    );
  }

  const apply = async (uid: string, role: (typeof ROLES)[number]) => {
    setMsg("");
    try {
      await setRole(uid.trim(), role);
      setMsg(`✅ ${uid.slice(0, 8)}… → ${role}`);
      refresh();
    } catch (e) {
      setMsg(`❌ ${e instanceof Error ? e.message : e}`);
    }
  };

  return (
    <div className="page">
      <h2>Admin</h2>
      <p className="tagline">
        Role management. Catalog moderation (delete any solution/initiative,
        contact always visible) is on the <a href="#/solutions">Solutions page</a> —
        as admin you see those controls on every record.
      </p>

      <h3>User roles</h3>
      <table className="milestones">
        <thead><tr><th>User UID</th><th>Role</th><th /></tr></thead>
        <tbody>
          {roles.map((r) => (
            <tr key={r.user_id}>
              <td><code>{r.user_id}</code></td>
              <td>{r.role}</td>
              <td>
                <select value={r.role}
                        onChange={(e) => apply(r.user_id, e.target.value as (typeof ROLES)[number])}>
                  {ROLES.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Grant a role</h3>
      <p className="field-hint">
        Find user UIDs in Supabase → Authentication → Users.
      </p>
      <div className="two-col">
        <input type="text" placeholder="user UID (uuid)" value={newUid}
               onChange={(e) => setNewUid(e.target.value)} />
        <div className="actions">
          <select value={newRole} onChange={(e) => setNewRole(e.target.value as (typeof ROLES)[number])}>
            {ROLES.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <button onClick={() => newUid.trim() && apply(newUid, newRole)}>Grant</button>
        </div>
      </div>
      {msg && <p className="badge subtle">{msg}</p>}

      <details>
        <summary>🧩 Problem Statements</summary>
        <ProblemStatementAdmin />
      </details>
    </div>
  );
}

/** Rename, delete (only when unused), merge duplicates, and add new
 *  entries to the shared problem_statements repository. */
function ProblemStatementAdmin() {
  const [rows, setRows] = useState<ProblemStatementRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [mergeTarget, setMergeTarget] = useState<Record<string, string>>({});
  const [newTitle, setNewTitle] = useState("");
  const [msg, setMsg] = useState("");

  const refresh = () => listAllProblemStatements().then(setRows).catch((e) => setMsg(String(e)));
  useEffect(() => { refresh(); }, []);

  const draftFor = (r: ProblemStatementRow) => drafts[r.id] ?? r.title;

  const save = async (r: ProblemStatementRow) => {
    const title = draftFor(r).trim();
    if (!title || title === r.title) return;
    if (!confirm(`Rename "${r.title}" to "${title}"? This relabels it for every initiative that uses it (${r.count} currently). This cannot be undone.`)) {
      setDrafts((d) => ({ ...d, [r.id]: r.title }));
      return;
    }
    setMsg("");
    try {
      await renameProblemStatement(r.id, title);
      setMsg(`✅ Renamed to "${title}"`);
      refresh();
    } catch (e) {
      setMsg(`❌ ${e instanceof Error ? e.message : e}`);
    }
  };

  const remove = async (r: ProblemStatementRow) => {
    if (r.count > 0) return;
    if (!confirm(`Delete "${r.title}"? This cannot be undone.`)) return;
    setMsg("");
    try {
      await deleteProblemStatement(r.id);
      setMsg(`✅ Deleted "${r.title}"`);
      refresh();
    } catch (e) {
      setMsg(`❌ ${e instanceof Error ? e.message : e}`);
    }
  };

  const merge = async (r: ProblemStatementRow) => {
    const targetId = mergeTarget[r.id];
    if (!targetId) return;
    const target = rows.find((x) => x.id === targetId);
    if (!target) return;
    if (!confirm(`Merge "${r.title}" into "${target.title}"? Every initiative using "${r.title}" will be repointed to "${target.title}", then "${r.title}" is deleted. This cannot be undone.`)) return;
    setMsg("");
    try {
      await mergeProblemStatements(r.id, targetId);
      setMsg(`✅ Merged "${r.title}" into "${target.title}"`);
      refresh();
    } catch (e) {
      setMsg(`❌ ${e instanceof Error ? e.message : e}`);
    }
  };

  const create = async () => {
    const title = newTitle.trim();
    if (!title) return;
    setMsg("");
    try {
      await findOrCreateProblemStatementId(title);
      setNewTitle("");
      setMsg(`✅ Added "${title}"`);
      refresh();
    } catch (e) {
      setMsg(`❌ ${e instanceof Error ? e.message : e}`);
    }
  };

  return (
    <div>
      <p className="tagline">
        The shared repository submitters pick from on the Problem Statement
        field. Renaming here updates every initiative that uses it (they
        share this one row). Delete is only available when unused — merge
        duplicates into a canonical title instead of deleting the duplicate
        outright.
      </p>
      <table className="milestones">
        <thead><tr><th>Title</th><th>Used by</th><th>Merge into</th><th /></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>
                <input type="text" value={draftFor(r)}
                       onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
                       onBlur={() => save(r)} />
              </td>
              <td>{r.count}</td>
              <td>
                <select value={mergeTarget[r.id] ?? ""}
                        onChange={(e) => setMergeTarget((m) => ({ ...m, [r.id]: e.target.value }))}>
                  <option value="">— pick a target —</option>
                  {rows.filter((x) => x.id !== r.id).map((x) => (
                    <option key={x.id} value={x.id}>{x.title}</option>
                  ))}
                </select>
                <button type="button" disabled={!mergeTarget[r.id]} onClick={() => merge(r)}>Merge</button>
              </td>
              <td>
                <button type="button" className="row-del" disabled={r.count > 0}
                        title={r.count > 0 ? "In use — merge or reassign first" : "Delete"}
                        onClick={() => remove(r)}>
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Add a problem statement</h3>
      <div className="two-col">
        <input type="text" placeholder="New problem statement title" value={newTitle}
               onChange={(e) => setNewTitle(e.target.value)} />
        <button onClick={create}>Add</button>
      </div>
      {msg && <p className="badge subtle">{msg}</p>}
    </div>
  );
}
