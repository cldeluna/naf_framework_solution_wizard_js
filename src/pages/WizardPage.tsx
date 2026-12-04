/** Design Solution Wizard page — puzzle board, section forms, artifacts, import/export. */
import { useWizard } from "../state/store";
import { useProfile } from "../state/profile";
import { isPristineDraft } from "../lib/pristine";
import { completionState } from "../lib/completion";
import { missingRequired } from "../lib/fieldRegistry";
import { renderReport } from "../lib/report";
import { renderMarkdown } from "../lib/markdown";
import { buildGanttSvg, ganttPngBlob } from "../lib/gantt";
import { buildZip, type ZipEntry } from "../lib/zip";
import PuzzleBoard from "../components/PuzzleBoard";
import SectionPanel from "../components/SectionPanel";
import CatalogActions from "../components/CatalogActions";
import { FRAME_SECTIONS, INNER_SECTIONS, type SectionKey } from "../data/sections";
import { GUIDED_ORDER, guidedStep } from "../data/guidedOrder";
import type { ReactNode } from "react";

/** Labeled button group — structure for the controls below the puzzle. */
function Group({ title, children, danger }: { title: string; children: ReactNode; danger?: boolean }) {
  return (
    <section className={danger ? "btn-group danger-group" : "btn-group"}>
      <h4 className="btn-group-title">{title}</h4>
      <div className="btn-group-body">{children}</div>
    </section>
  );
}

function ModeIndicator() {
  const experienceMode = useWizard((s) => s.experienceMode);
  const fieldView = useWizard((s) => s.fieldView);
  const modeLabel = experienceMode === "guided" ? "🧭 Guided" : "🧵 Free Form";
  const viewLabel = fieldView === "all" ? "🗂️ Detailed" : "🔎 Compact";
  return (
    <span className="badge subtle">
      {modeLabel} · {viewLabel}
    </span>
  );
}

function SaveIndicator() {
  const savedAt = useWizard((s) => s.savedAt);
  const draftRestored = useWizard((s) => s.draftRestored);
  return (
    <span className="badge subtle">
      {savedAt
        ? `Draft autosaved ${new Date(savedAt).toLocaleTimeString()}`
        : draftRestored
          ? "Draft restored from this browser"
          : "Autosave on"}
    </span>
  );
}

function download(blob: Blob, filename: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function baseName(title: string) {
  const t = (title || "untitled").replace(/[^A-Za-z0-9_-]+/g, "_");
  const ts = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  return `naf_report_${t}_${ts}`;
}

export default function WizardPage() {
  const payload = useWizard((s) => s.payload);
  const openSection = useWizard((s) => s.openSection);
  const reset = useWizard((s) => s.reset);
  const hasProfile = useProfile((s) => s.status === "ready" && !!s.profile);
  const profileFilled = useWizard((s) => s.profileFilled);
  const loadedInitiative = useWizard((s) => s.loadedInitiative);

  /** Start over. Confirms only when there's something to lose. */
  const newSubmission = () => {
    if (!isPristineDraft(payload, profileFilled)) {
      const lines = [
        "Start a new submission?",
        "",
        "Your current draft will be cleared. Download it or save it to the catalog first if you want to keep it.",
      ];
      if (loadedInitiative) lines.push("", "Changes you haven't saved to the catalog will be lost.");
      if (hasProfile) lines.push("", "Author and My Role will be filled in from your profile.");
      if (!confirm(lines.join("\n"))) return;
    }
    reset();
  };
  const experienceMode = useWizard((s) => s.experienceMode);
  const setExperienceMode = useWizard((s) => s.setExperienceMode);
  const completed = completionState(payload);
  const anyContent = Object.values(completed).some(Boolean);

  const ganttSvg = buildGanttSvg(payload.timeline.items, payload.initiative.title || "Project Timeline");
  const reportMd = renderReport(payload, { ganttImagePath: ganttSvg ? "images/Gantt.png" : null });

  const exportJson = () => {
    const full = { ...payload, naf_report_md: reportMd };
    download(new Blob([JSON.stringify(full, null, 2)], { type: "application/json" }),
             `${baseName(payload.initiative.title)}.json`);
  };

  /** ZIP bundle: JSON + Markdown report + Gantt.png + branding icon. */
  const exportZip = async () => {
    const base = baseName(payload.initiative.title);
    const full = { ...payload, naf_report_md: reportMd };
    const entries: ZipEntry[] = [
      { name: `${base}.json`, data: JSON.stringify(full, null, 2) },
      { name: `${base}.md`, data: reportMd },
    ];
    if (ganttSvg) {
      try {
        const png = await ganttPngBlob(ganttSvg);
        entries.push({ name: "images/Gantt.png", data: new Uint8Array(await png.arrayBuffer()) });
      } catch { /* rasterization unavailable — ZIP ships without the PNG */ }
    }
    try {
      const icon = await fetch("images/naf_icon.png");
      if (icon.ok) entries.push({ name: "images/naf_icon.png", data: new Uint8Array(await icon.arrayBuffer()) });
    } catch { /* branding icon optional */ }
    download(buildZip(entries), `${base}.zip`);
  };

  const importJson = (file: File) => {
    file.text().then((text) => {
      try {
        useWizard.getState().loadPayload(JSON.parse(text));
        alert("Loaded — your wizard has been rehydrated from the file.");
      } catch (e) {
        alert(`Could not load file: ${e instanceof Error ? e.message : e}`);
      }
    });
  };

  return (
    <div className="page">
      <div className="wizard-toolbar">
        <ModeIndicator />
        <SaveIndicator />
      </div>

      <p className="tagline">
        Click a puzzle piece to describe that part of your automation solution.
        The frame is your project context; the six inner pieces are the NAF
        framework components.
        {experienceMode === "guided" && " Numbered steps guide you through the recommended order."}
        {experienceMode === "freeform" && (
          <>
            {" "}Not sure where to start?{" "}
            <button type="button" className="link-btn" onClick={() => setExperienceMode("guided")}>
              Use Guided mode
            </button>{" "}
            for numbered steps in the recommended order.
          </>
        )}
      </p>

      {experienceMode === "guided" && !completed.problem_statement && (
        <p className="callout info">
          👆 <strong>Step 1 — Start here:</strong> open <strong>Problem Statement &amp; Use Case</strong> to lay the foundation for your design.
        </p>
      )}

      <PuzzleBoard completed={completed} onOpen={(k) => openSection(k)}
                   stepNumbers={experienceMode === "guided"
                     ? Object.fromEntries(GUIDED_ORDER.map((k, i) => [k, i + 1])) as Record<import("../data/sections").SectionKey, number>
                     : undefined} />

      {(() => {
        const sectionBtn = (s: { key: string; label: string; color: string; icon: string; tag?: string }) => {
          const key = s.key as SectionKey;
          const missing = missingRequired(payload, key).length;
          const step = experienceMode === "guided" ? guidedStep(key) : 0;
          const isNext = experienceMode === "guided" &&
            step === (GUIDED_ORDER.findIndex((k) => !completed[k]) + 1);
          return (
            <button key={s.key} className={isNext ? "section-btn next-up" : "section-btn"}
                    style={{ borderColor: s.color }}
                    title={missing ? "Has required fields still to complete" : undefined}
                    onClick={() => openSection(s.key)}>
              {completed[key] ? "✅" : s.icon}{" "}
              {step > 0 && <span className="step-badge">{step}</span>}
              {s.tag && <span className="tag-chip" style={{ background: s.color }}>{s.tag}</span>}{" "}
              {s.label}
            </button>
          );
        };
        return (
          <div className="btn-groups">
            <Group title="🧩 Puzzle Border — Project Context">
              {FRAME_SECTIONS.map(sectionBtn)}
            </Group>
            <Group title="⚙️ Solution — NAF Framework Components">
              <div className="naf-rows">
                {(experienceMode === "guided"
                  ? [["presentation"], ["intent"], ["orchestration", "observability"], ["collector", "executor"]]
                  : [["presentation"], ["observability", "orchestration", "intent"], ["collector", "executor"]]
                ).map((row, i) => (
                  <div key={i} className="naf-row">
                    {row.map((k) => sectionBtn(INNER_SECTIONS.find((s) => s.key === k)!))}
                  </div>
                ))}
              </div>
            </Group>
          </div>
        );
      })()}

      {missingRequired(payload).length > 0 ? (
        <p className="callout warn">
          ⚠️ {missingRequired(payload).length} required field(s) still missing —
          needed before saving to the shared catalog. File download works anytime.
        </p>
      ) : (
        <p className="callout success">✅ All required fields complete — ready for the catalog.</p>
      )}

      {anyContent && (
        <details className="catalog-item">
          <summary>📄 Detailed solution description (preview)</summary>
          {ganttSvg && (
            <div className="gantt-wrap" dangerouslySetInnerHTML={{ __html: ganttSvg }} />
          )}
          {/* markdown-it renders with html:false — user content cannot inject markup */}
          <div className="report-preview report-html"
               dangerouslySetInnerHTML={{ __html: renderMarkdown(reportMd) }} />
        </details>
      )}

      <div className="btn-groups">
        <Group title="📂 Open">
          <button className="danger" onClick={newSubmission}
                  title="Clear the wizard and start a new submission">
            📄 New submission
          </button>
          <label className="file-btn">
            Load naf_report_*.json
            <input type="file" accept=".json" hidden
                   onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          </label>
        </Group>
        <Group title="💾 Download">
          <button onClick={exportZip} disabled={!anyContent}
                  title={anyContent ? "JSON + Markdown report + Gantt" : "Fill in a section first"}>
            📦 Bundle (JSON + MD + Gantt)
          </button>
          <button onClick={exportJson}>JSON only</button>
        </Group>
        <Group title="🗄 Shared Catalog">
          <CatalogActions />
        </Group>
      </div>

      <SectionPanel />
    </div>
  );
}
