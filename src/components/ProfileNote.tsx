/**
 * My Role helper: tells the user which answers came from their profile and
 * lets them save the current answers as profile defaults. This button is
 * the stop-gap until a dedicated Edit Profile page exists.
 */
import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useWizard } from "../state/store";
import { useProfile } from "../state/profile";
import { PROFILE_FIELDS, profileFromPayload, sameProfile } from "../lib/profile";

export default function ProfileNote() {
  const auth = useAuth();
  const payload = useWizard((s) => s.payload);
  const filled = useWizard((s) => s.profileFilled);
  const { profile, status, save } = useProfile();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!auth.configured) return null;
  if (!auth.user) {
    return (
      <p className="field-hint">
        Signed-in users can save their name and My Role as defaults, so future submissions start pre-filled.
      </p>
    );
  }

  const current = profileFromPayload(payload);
  const hasAnswers = PROFILE_FIELDS.some((f) => current[f.key] !== "");
  // "error" = profile table unreachable (e.g. migration 0011 not applied yet): hide, don't offer a save that fails.
  const canSave = hasAnswers && status === "ready" && !sameProfile(profile, current);
  const filledLabels = PROFILE_FIELDS.filter((f) => filled.includes(f.path)).map((f) => f.label);

  const onSave = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await save(auth.user!.id, current);
      setMsg({ ok: true, text: "Saved. New submissions will start with these answers." });
    } catch {
      setMsg({ ok: false, text: "Couldn't save your profile right now. Your submission is unaffected." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="profile-note">
      {filledLabels.length > 0 && (
        <p className="field-hint">
          ✓ Filled in from your profile: {filledLabels.join(", ")}. Changes here apply only to this submission.
        </p>
      )}
      {canSave && (
        <p className="field-hint">
          <button type="button" className="link-btn" disabled={busy} onClick={onSave}>
            💾 Save as my profile defaults
          </button>{" "}
          — stores your Author name and the two My Role answers above (not the delivery team) for future submissions.
        </p>
      )}
      {msg && <p className="field-hint" role="status" style={msg.ok ? undefined : { color: "var(--danger, #e57373)" }}>{msg.text}</p>}
    </div>
  );
}
