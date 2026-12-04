/**
 * "Is there anything here worth warning about before starting over?"
 * A draft is pristine when it equals a fresh one, ignoring what the app
 * filled in on its own: profile pre-fills, and the default milestone
 * template the Staffing & Timeline form seeds (with computed dates) the
 * first time it opens.
 */
import { WizardPayloadSchema, type WizardPayload } from "../types/wizardPayload";
import { DEFAULT_MILESTONES } from "../data/options";

function untouchedTimelineSeed(tl: WizardPayload["timeline"]): boolean {
  const seeded =
    tl.items.length === DEFAULT_MILESTONES.length &&
    tl.items.every((it, i) =>
      it.name === DEFAULT_MILESTONES[i].name &&
      it.duration_bd === DEFAULT_MILESTONES[i].duration_bd &&
      it.notes.trim() === "");
  return (
    (tl.items.length === 0 || seeded) &&
    tl.build_buy === "" && tl.staff_count === 0 && tl.external_staff_count === 0 &&
    tl.staffing_plan_md.trim() === "" && tl.holiday_region === ""
  );
}

export function isPristineDraft(payload: WizardPayload, profileFilled: string[] = []): boolean {
  const copy = structuredClone(payload) as WizardPayload;
  for (const path of profileFilled) {
    const [section, field] = path.split(".");
    const obj = (copy as unknown as Record<string, Record<string, unknown>>)[section];
    if (obj && field in obj) obj[field] = "";
  }
  const fresh = WizardPayloadSchema.parse({});
  if (untouchedTimelineSeed(copy.timeline)) copy.timeline = fresh.timeline;
  return JSON.stringify(copy) === JSON.stringify(fresh);
}
