/**
 * Wizard store — single WizardPayload object + continuous localStorage
 * autosave (SPEC §3.4). Every input writes here immediately; there is no
 * submit-to-commit step, so nothing the user types can be silently lost.
 */
import { create } from "zustand";
import { WizardPayloadSchema, type WizardPayload } from "../types/wizardPayload";
import { normalizePayload } from "../types/normalize";

const DRAFT_KEY = "naf-wizard-draft-v1";

/**
 * Where the current draft came from — decides whether a signed-in user's
 * profile may pre-fill it. "new" = fresh start or Clear (eligible);
 * "prefilled" = profile already applied once (don't refill fields the user
 * deliberately cleared); "loaded" = file import or catalog load (never).
 */
export type DraftOrigin = "new" | "prefilled" | "loaded";
const ORIGIN_KEY = "naf-wizard-draft-origin";

function readOrigin(restored: boolean): DraftOrigin {
  if (!restored) return "new";
  try {
    const v = localStorage.getItem(ORIGIN_KEY);
    if (v === "new" || v === "prefilled" || v === "loaded") return v;
  } catch { /* storage unavailable */ }
  // Drafts saved before origin tracking existed: don't guess, never prefill.
  return "loaded";
}

function writeOrigin(origin: DraftOrigin) {
  try { localStorage.setItem(ORIGIN_KEY, origin); } catch { /* ignore */ }
}

export function emptyPayload(): WizardPayload {
  return WizardPayloadSchema.parse({});
}

function loadDraft(): { payload: WizardPayload; restored: boolean } {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const res = WizardPayloadSchema.safeParse(normalizePayload(JSON.parse(raw)));
      if (res.success) return { payload: res.data, restored: true };
    }
  } catch {
    /* corrupt draft -> start fresh */
  }
  return { payload: emptyPayload(), restored: false };
}

/** Immutably set a dotted path, e.g. set(payload, "initiative.title", v). */
function setPath<T>(obj: T, path: string, value: unknown): T {
  const keys = path.split(".");
  const root: Record<string, unknown> = { ...(obj as Record<string, unknown>) };
  let cur = root;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    const next = cur[k];
    cur[k] = Array.isArray(next) ? [...next] : { ...(next as Record<string, unknown>) };
    cur = cur[k] as Record<string, unknown>;
  }
  cur[keys[keys.length - 1]] = value;
  return root as T;
}

export type FieldView = "all" | "required";
const VIEW_KEY = "naf-wizard-field-view";

export type ExperienceMode = "freeform" | "guided";
const EXP_KEY = "naf-wizard-experience";

export interface WizardStore {
  payload: WizardPayload;
  /** True when this session started from a restored localStorage draft. */
  draftRestored: boolean;
  savedAt: number | null;
  activeSection: string | null;
  /** Global field view: "required" hides optional fields (compact). */
  fieldView: FieldView;
  setFieldView: (v: FieldView) => void;
  /** UX experience: guided adds step numbers + Next button; freeform is open. */
  experienceMode: ExperienceMode;
  setExperienceMode: (v: ExperienceMode) => void;
  setField: (path: string, value: unknown) => void;
  openSection: (key: string | null) => void;
  /**
   * Set when the current wizard content was loaded from the catalog — enables
   * Update-vs-Save-as-new when it's the signed-in user's own initiative.
   */
  /** Catalog entry the draft came from. `copiedFromAuthor` is set when it was
   *  someone else's entry and the Author was switched to the current user. */
  loadedInitiative: { id: string; ownerId: string | null; copiedFromAuthor?: string } | null;
  /** Lenient-load a raw JSON object (file import / DB load). Throws on hard failure. */
  /** `myAuthor` (catalog loads by a signed-in user): if the entry belongs to
   *  someone else, the copy's Author becomes `myAuthor` and the original is
   *  remembered as `copiedFromAuthor`. */
  loadPayload: (raw: unknown, from?: { id: string; ownerId: string | null; myUserId?: string; myAuthor?: string }) => void;
  reset: () => void;
  draftOrigin: DraftOrigin;
  /** Payload paths filled from the user's profile this session (for the UI hint). */
  profileFilled: string[];
  /** Fill empty fields from the profile once per new draft. */
  prefillFromProfile: (fill: (p: WizardPayload) => { payload: WizardPayload; filled: string[] }) => void;
  /** Explicit user action: fill the CURRENT draft's empty fields from the profile, whatever its origin. */
  fillDraftFromProfile: (fill: (p: WizardPayload) => { payload: WizardPayload; filled: string[] }) => string[];
}

const initial = loadDraft();
const initialOrigin = readOrigin(initial.restored);
writeOrigin(initialOrigin);

export const useWizard = create<WizardStore>((set) => ({
  payload: initial.payload,
  draftRestored: initial.restored,
  savedAt: null,
  activeSection: null,
  fieldView: (localStorage.getItem(VIEW_KEY) as FieldView) || "required",
  setFieldView: (v) => {
    localStorage.setItem(VIEW_KEY, v);
    set({ fieldView: v });
  },
  experienceMode: (localStorage.getItem(EXP_KEY) as ExperienceMode) || "freeform",
  setExperienceMode: (v) => {
    localStorage.setItem(EXP_KEY, v);
    set({ experienceMode: v });
  },
  setField: (path, value) =>
    set((s) => ({ payload: setPath(s.payload, path, value) })),
  openSection: (key) => set({ activeSection: key }),
  loadedInitiative: null,
  loadPayload: (raw, from) => {
    let parsed = WizardPayloadSchema.parse(normalizePayload(raw));
    let loaded: WizardStore["loadedInitiative"] = from ? { id: from.id, ownerId: from.ownerId } : null;
    if (from?.myUserId && from.ownerId !== from.myUserId) {
      const original = parsed.initiative.author;
      const mine = (from.myAuthor ?? "").trim().slice(0, 100);
      parsed = { ...parsed, initiative: { ...parsed.initiative, author: mine } };
      loaded = { id: from.id, ownerId: from.ownerId, copiedFromAuthor: original };
    }
    writeOrigin("loaded");
    set({ payload: parsed, loadedInitiative: loaded, draftOrigin: "loaded", profileFilled: [] });
  },
  reset: () => {
    localStorage.removeItem(DRAFT_KEY);
    writeOrigin("new");
    set({ payload: emptyPayload(), draftRestored: false, savedAt: null, loadedInitiative: null,
          draftOrigin: "new", profileFilled: [] });
  },
  draftOrigin: initialOrigin,
  profileFilled: [],
  prefillFromProfile: (fill) =>
    set((s) => {
      if (s.draftOrigin !== "new") return {};
      const { payload, filled } = fill(s.payload);
      writeOrigin("prefilled");
      return { payload, profileFilled: filled, draftOrigin: "prefilled" };
    }),
  fillDraftFromProfile: (fill) => {
    let added: string[] = [];
    set((s) => {
      const { payload, filled } = fill(s.payload);
      added = filled;
      if (!filled.length) return {};
      return { payload, profileFilled: [...new Set([...s.profileFilled, ...filled])] };
    });
    return added;
  },
}));

// ── Autosave: debounced persist of every payload change ─────────
let timer: ReturnType<typeof setTimeout> | undefined;
let lastSaved: WizardPayload | null = null;

useWizard.subscribe((state) => {
  if (state.payload === lastSaved) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state.payload));
      lastSaved = state.payload;
      useWizard.setState({ savedAt: Date.now() });
    } catch {
      /* storage full/unavailable — draft persistence degrades silently */
    }
  }, 400);
});
