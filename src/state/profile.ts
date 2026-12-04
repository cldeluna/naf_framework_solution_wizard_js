/**
 * Signed-in user's profile (see lib/profile.ts). Loaded once per sign-in,
 * then applied to every NEW draft (fresh start or Clear) — never to a
 * restored-from-file or catalog-loaded one.
 */
import { useEffect } from "react";
import { create } from "zustand";
import { applyProfile, deleteProfile, fetchProfile, saveProfile, type Profile } from "../lib/profile";
import { useWizard } from "./store";

type Status = "idle" | "loading" | "ready" | "error";

interface ProfileStore {
  userId: string | null;
  status: Status;
  profile: Profile | null;
  load: (userId: string) => Promise<void>;
  save: (userId: string, p: Profile) => Promise<void>;
  remove: (userId: string) => Promise<void>;
  clear: () => void;
}

export const useProfile = create<ProfileStore>((set, get) => ({
  userId: null,
  status: "idle",
  profile: null,
  load: async (userId) => {
    if (get().userId === userId && get().status !== "error") return;
    set({ userId, status: "loading", profile: null });
    try {
      const profile = await fetchProfile(userId);
      if (get().userId === userId) set({ status: "ready", profile });
    } catch {
      // Missing table (migration not applied) or network: degrade silently —
      // the wizard works exactly as before, just without defaults.
      if (get().userId === userId) set({ status: "error" });
    }
  },
  save: async (userId, p) => {
    await saveProfile(userId, p);
    set({ userId, status: "ready", profile: p });
  },
  remove: async (userId) => {
    await deleteProfile(userId);
    set({ userId, status: "ready", profile: null });
  },
  clear: () => set({ userId: null, status: "idle", profile: null }),
}));

/** Mount once (App): sync the profile with the session and prefill new drafts. */
export function useProfileSync(userId: string | null) {
  const { load, clear, status, profile } = useProfile();
  const draftOrigin = useWizard((s) => s.draftOrigin);
  const prefill = useWizard((s) => s.prefillFromProfile);

  useEffect(() => {
    if (userId) void load(userId);
    else clear();
  }, [userId, load, clear]);

  useEffect(() => {
    if (status === "ready" && profile && draftOrigin === "new") {
      prefill((p) => applyProfile(p, profile));
    }
  }, [status, profile, draftOrigin, prefill]);
}
