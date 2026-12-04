/**
 * User profile — private per-user defaults (table `user_profiles`, migration
 * 0011) that are COPIED into a new submission's empty fields. Snapshot
 * semantics: the payload never references the profile, so the wizard
 * payload format is unchanged and past submissions never change.
 *
 * Only "about me" answers belong here. The delivery team (my_role.developer)
 * is a per-project choice and is deliberately excluded.
 */
import { supabase } from "./supabase";
import type { WizardPayload } from "../types/wizardPayload";

export interface Profile {
  author: string;
  who: string;
  skills: string;
}

/** Profile key → wizard payload path it pre-fills. */
export const PROFILE_FIELDS: { key: keyof Profile; path: string; label: string }[] = [
  { key: "author", path: "initiative.author", label: "Author" },
  { key: "who", path: "my_role.who", label: "Who's filling out this wizard" },
  { key: "skills", path: "my_role.skills", label: "Technical skills" },
];

const blank = (v: unknown) => String(v ?? "").trim() === "";

function get(payload: WizardPayload, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], payload);
}

/**
 * Fill ONLY empty payload fields from the profile. Pure; returns the
 * (possibly) updated payload plus the paths that were filled.
 */
export function applyProfile(payload: WizardPayload, profile: Profile): { payload: WizardPayload; filled: string[] } {
  const filled: string[] = [];
  const next = {
    ...payload,
    initiative: { ...payload.initiative },
    my_role: { ...payload.my_role },
  };
  for (const f of PROFILE_FIELDS) {
    const value = profile[f.key].trim();
    if (!value || !blank(get(payload, f.path))) continue;
    const [section, field] = f.path.split(".") as ["initiative" | "my_role", string];
    (next[section] as Record<string, unknown>)[field] = value;
    filled.push(f.path);
  }
  return { payload: filled.length ? next : payload, filled };
}

export const EMPTY_PROFILE: Profile = { author: "", who: "", skills: "" };

/** Trim every value and apply the database length limits. */
export function normalizeProfile(p: Profile): Profile {
  return { author: p.author.trim().slice(0, 100), who: p.who.trim().slice(0, 200), skills: p.skills.trim().slice(0, 300) };
}

/** The profile values the current payload would save. */
export function profileFromPayload(payload: WizardPayload): Profile {
  return {
    author: payload.initiative.author.trim(),
    who: payload.my_role.who.trim(),
    skills: payload.my_role.skills.trim(),
  };
}

export function sameProfile(a: Profile | null, b: Profile): boolean {
  return !!a && PROFILE_FIELDS.every((f) => a[f.key] === b[f.key]);
}

// ── Supabase I/O (RLS: owner-only) ──────────────────────────────
interface ProfileRow { author: string; my_role_who: string; my_role_skills: string }

export async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("user_profiles")
    .select("author, my_role_who, my_role_skills")
    .eq("user_id", userId)
    .maybeSingle<ProfileRow>();
  if (error) throw error;
  return data ? { author: data.author, who: data.my_role_who, skills: data.my_role_skills } : null;
}

export async function saveProfile(userId: string, p: Profile): Promise<void> {
  if (!supabase) throw new Error("Profiles need a database connection.");
  const { error } = await supabase.from("user_profiles").upsert({
    user_id: userId,
    author: p.author.slice(0, 100),
    my_role_who: p.who.slice(0, 200),
    my_role_skills: p.skills.slice(0, 300),
  });
  if (error) throw error;
}

/** Remove the profile entirely (new submissions then start blank). */
export async function deleteProfile(userId: string): Promise<void> {
  if (!supabase) throw new Error("Profiles need a database connection.");
  const { error } = await supabase.from("user_profiles").delete().eq("user_id", userId);
  if (error) throw error;
}
