/**
 * My Profile — edit the signed-in user's private defaults (lib/profile.ts):
 * Author + My Role (who / skills). These are COPIED into the empty fields of
 * new submissions; editing here never changes saved or open submissions,
 * unless the user explicitly fills the open draft's empty fields.
 */
import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useProfile } from "../state/profile";
import { useWizard } from "../state/store";
import { navigate } from "../lib/router";
import { applyProfile, EMPTY_PROFILE, normalizeProfile, sameProfile, type Profile } from "../lib/profile";
import { RadioWithOther, TextInput, TooltipIcon } from "../components/fields";
import * as OPT from "../data/options";

type Msg = { ok: boolean; text: string } | null;

export default function ProfilePage() {
  const auth = useAuth();
  const { status, profile, userId } = useProfile();

  let body: React.JSX.Element;
  if (!auth.configured) {
    body = <p>Profiles need the shared catalog database, which isn't connected in this JSON-only mode.</p>;
  } else if (!auth.ready || (auth.user && (status === "idle" || status === "loading"))) {
    body = <p className="field-hint">Loading your profile…</p>;
  } else if (!auth.user) {
    body = (
      <p>
        <button type="button" onClick={auth.signInWithGoogle}>🔐 Sign in with Google</button>{" "}
        to set up a profile. Your name and My Role answers are then filled in for you on every new submission.
      </p>
    );
  } else if (status === "error") {
    body = <p className="field-hint">Couldn't load your profile right now. Please try again later — the wizard works as usual meanwhile.</p>;
  } else {
    // Re-mount the form when the stored profile changes (load, save, delete).
    const googleName = String(auth.user.user_metadata?.full_name ?? auth.user.user_metadata?.name ?? "").trim();
    body = <ProfileForm key={`${userId}:${JSON.stringify(profile)}`} userId={auth.user.id} stored={profile}
                        suggestedAuthor={googleName} />;
  }

  return (
    <div className="page">
      <h2>👤 My Profile</h2>
      <p className="tagline">
        Answers about you that stay the same from project to project. They are filled in automatically
        when you start a new submission, and you can still change them for any single submission.
      </p>
      {body}
    </div>
  );
}

function ProfileForm({ userId, stored, suggestedAuthor }: { userId: string; stored: Profile | null; suggestedAuthor: string }) {
  const { save, remove } = useProfile();
  const fillDraft = useWizard((s) => s.fillDraftFromProfile);
  // First-time users: suggest the sign-in name as Author. Only saved if they click Save.
  const suggested = !stored && suggestedAuthor !== "";
  const [form, setForm] = useState<Profile>(stored ?? { ...EMPTY_PROFILE, author: suggestedAuthor.slice(0, 100) });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const clean = normalizeProfile(form);
  const dirty = !sameProfile(stored ?? EMPTY_PROFILE, clean);
  const empty = clean.author === "" && clean.who === "" && clean.skills === "";
  const set = (k: keyof Profile) => (v: string) => { setForm({ ...form, [k]: v }); setMsg(null); };

  const run = async (fn: () => Promise<void>, ok: string, fail: string) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
      setMsg({ ok: true, text: ok });
    } catch {
      setMsg({ ok: false, text: fail });
    } finally {
      setBusy(false);
    }
  };

  const onSave = () =>
    run(() => save(userId, clean), "Saved. New submissions will start with these answers.",
        "Couldn't save your profile right now. Please try again.");

  const onDelete = () => {
    if (!window.confirm("Delete your profile? New submissions will start with these fields blank. Past submissions are not affected.")) return;
    void run(() => remove(userId), "Profile deleted.", "Couldn't delete your profile right now. Please try again.");
  };

  const onFillDraft = () => {
    if (!stored) return;
    const filled = fillDraft((p) => applyProfile(p, stored));
    setMsg(filled.length
      ? { ok: true, text: `Filled ${filled.length} empty field${filled.length === 1 ? "" : "s"} in your open submission.` }
      : { ok: true, text: "Your open submission already has answers for these fields — nothing was changed." });
  };

  return (
    <>
      {!stored && (
        <p className="field-hint">You don't have a profile yet. Fill in any of the fields below and save.</p>
      )}

      <label className="field">
        <span className="field-label">
          Author
          <TooltipIcon text="Your name or your team's name. Pre-fills the Author field on the Problem Statement & Use Case piece, which appears on your entry in the community catalog." />
        </span>
        <TextInput value={form.author} maxLength={100} onChange={set("author")} />
        {suggested && form.author === suggestedAuthor.slice(0, 100) && (
          <span className="field-hint">
            Suggested from your Google sign-in. Change it to how you want to be credited (a team name is fine), then save.
          </span>
        )}
        <span className="field-hint">
          Author is the public credit on your catalog entries. Your sign-in name and email are only shown as a
          contact if you opt in when saving.
        </span>
      </label>

      <div className="field">
        <span className="field-label">
          Who's filling out this wizard?
          <TooltipIcon text="Your usual relationship to the projects you submit. Pre-fills the same question under My Role." />
        </span>
        <RadioWithOther name="profile-who" options={OPT.MY_ROLE_WHO} value={form.who} onChange={set("who")} />
      </div>

      <div className="field">
        <span className="field-label">
          What best describes your technical skills?
          <TooltipIcon text="Your automation and programming experience. Pre-fills the same question under My Role." />
        </span>
        <RadioWithOther name="profile-skills" options={OPT.MY_ROLE_SKILLS} value={form.skills} onChange={set("skills")} />
      </div>

      <p className="field-hint">
        Not included: the delivery team (who will build it). That changes from project to project, so it's
        asked on the Staffing &amp; Timeline piece each time.
      </p>

      <div className="profile-actions">
        <button type="button" disabled={busy || !dirty || (empty && !stored)} onClick={onSave}>
          💾 Save profile
        </button>
        <button type="button" disabled={busy || !dirty} onClick={() => { setForm(stored ?? EMPTY_PROFILE); setMsg(null); }}
                title={stored ? "Go back to your saved profile" : "Clear the form"}>
          Undo changes
        </button>
        {stored && (
          <button type="button" disabled={busy} onClick={onDelete}>🗑 Delete profile</button>
        )}
      </div>

      {msg && (
        <p className="field-hint" role="status" style={msg.ok ? undefined : { color: "var(--danger, #e57373)" }}>
          {msg.text}
        </p>
      )}

      <h3>How your profile is used</h3>
      <ul className="field-hint">
        <li>It is <strong>private</strong> — only you can see it. Your answers become visible to others only when you save a submission to the catalog.</li>
        <li>It fills in <strong>only empty fields</strong> on a <strong>new</strong> submission. Files you open and catalog entries you load are never changed.</li>
        <li>Editing your profile never changes past submissions, and editing a submission never changes your profile.</li>
      </ul>

      {stored && !dirty && (
        <p className="field-hint">
          Already started a submission?{" "}
          <button type="button" className="link-btn" onClick={onFillDraft}>Fill its empty fields from my profile</button>{" "}
          or{" "}
          <button type="button" className="link-btn" onClick={() => navigate("/wizard")}>go to the wizard</button>.
        </p>
      )}
    </>
  );
}
