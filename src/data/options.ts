/**
 * Curated option catalogs — extracted verbatim from the Streamlit section
 * dialogs (pages/20_NAF_Solution_Wizard.py) and the reference YAML/JSON files
 * in the original repo. Keep option strings EXACTLY as in the original so
 * exports remain comparable and legacy JSON round-trips.
 */

// ── Presentation ────────────────────────────────────────────────
export const PRESENTATION_USERS = [
  "Network Engineers", "IT", "Operations", "Help Desk",
  "Other IT Organizations", "Any User", "Authorized Users", "Automation Pipeline",
];
export const PRESENTATION_INTERACTIONS = [
  "CLI", "Purpose-built Web GUI", "Other GUI",
  "API", "Commercial Product/GUI", "Open Source Product/GUI",
];
export const PRESENTATION_TOOLS = [
  "Python", "Python Web Framework (Streamlit, Flask, etc.)",
  "General Web Framework", "Automation Framework",
  "REST API", "GraphQL API", "Custom API",
];
export const PRESENTATION_AUTH = [
  "No Authentication (suitable only for demos and very specific use cases)",
  "Repository authorization/sharing",
  "Built-in (to the automation) Authentication via Username/Password or TOKEN",
  "Custom Authentication to external system (AD, SSH Keys, OAUTH2)",
];

// ── Intent ──────────────────────────────────────────────────────
export const INTENT_DEVELOPMENT = [
  "Templates", "Policies", "Service Profiles",
  "Model-driven (data models)", "Declarative (YAML/JSON)", "Forms/GUI",
  "Commercial Product/System", "Open Source Product/System",
];
export const INTENT_PROVIDED = [
  "Manual", "Text file", "Serialized format (JSON, YAML)", "CSV", "Excel", "API",
];

// ── Observability ───────────────────────────────────────────────
// NAF: Observability PERSISTS and ANALYZES the actual state the Collector
// gathers (history, queries, drift from intent). How data is gathered lives
// on the Collector piece.
export const OBSERVABILITY_METHODS = [
  "Commercial observability tool/framework",
  "Open Source observability tool/framework",
  "Purpose-built Python Script",
  "Manual",
  "Not stored — state is checked live at run time only",
  "Not applicable",
];
/** Retired choices still accepted from older submissions (shown only when selected). */
export const LEGACY_OBSERVABILITY_METHODS: Record<string, string> = {
  "API call": "“API call” describes how data is gathered — that's now asked on the Collector piece.",
};
// ── Orchestration ───────────────────────────────────────────────
export const ORCHESTRATION_CHOICES = [
  "Yes, using a commercial orchestration system/framework",
  "Yes, using an open source orchestration system/framework",
  "No, will orchestrate manually or in code",
  "Not applicable",
];

// ── Collector ───────────────────────────────────────────────────
export const COLLECTOR_METHODS = [
  "SNMP", "CLI/SSH", "NETCONF", "gNMI",
  "REST API", "Webhooks", "Syslog", "Streaming Telemetry",
  "Not applicable",
];
export const COLLECTOR_AUTH = ["Username/Password", "SSH Keys", "OAuth2", "API Token", "mTLS"];
export const COLLECTOR_HANDLING = ["None", "Rate limiting", "Retries", "Exponential backoff", "Buffering/Queue"];
export const COLLECTOR_NORMALIZATION = ["None", "Timestamping", "Tagging/labels", "Topology enrichment", "Schema mapping"];
export const COLLECTOR_TOOLS = ["None", "Open Source Software", "Commercial/Enterprise Product", "In-house Software"];

// ── Executor ────────────────────────────────────────────────────
export const EXECUTOR_METHODS = [
  "Commercial execution tool/framework",
  "Open Source execution tool/framework",
  "Custom Python scripts",
  "Not applicable",
];

// ── My Role (Stakeholders piece) ────────────────────────────────
export const MY_ROLE_WHO = [
  "I'm a network engineer.",
  "I'm a security engineer.",
  "I'm a software developer.",
  "I manage technical projects or teams.",
];
export const MY_ROLE_SKILLS = [
  "I have some scripting skills and basic software development experience.",
  "I am an advanced software developer.",
  "I provide techncial management on network and automation projects.",
];
// ── Delivery team (Staffing piece) ──────────────────────────────
// WHO implements the automation. Asked on the Staffing & Timeline piece but
// stored at `my_role.developer` — the legacy path is kept so existing files,
// Supabase rows (`initiatives.my_role` jsonb column) and older wizard builds
// stay compatible. The first three strings are the original values verbatim.
export const DELIVERY_TEAM_OPTIONS = [
  "I'll do it myself.",
  "My in-house team and I will build it.",
  "We will have outside experts build it, but I'll provide technical oversight.",
  "A mix of in-house staff and outside experts will build it.",
];

// ── Stakeholder catalog (stakeholders.json) ─────────────────────
/** Groups shown in Compact view (recommended tier in the field registry). */
export const COMPACT_STAKEHOLDER_CATEGORIES = [
  "Technical Stakeholders",
  "Business and Leadership Stakeholders",
];
export const STAKEHOLDER_CATALOG: Record<string, string[]> = {
  "Technical Stakeholders": [
    "Individual Network Engineer", "Network Engineering team",
    "Network Operations (NOC) team", "Security engineering / operations",
    "SRE / Platform engineering", "Application / Dev teams (software engineering)", "None",
  ],
  "User and Customer Stakeholders": [
    "Internal users (ITSM / Service Desk)",
    "Internal users (application / dev teams consuming automation)",
    "External customers / tenants (if applicable)", "None",
  ],
  "Governance and Risk Stakeholders": [
    "Compliance / risk officer", "Security officer / CISO staff",
    "Enterprise risk management team", "None",
  ],
  "Business and Leadership Stakeholders": [
    "Executive sponsor (CIO / CTO / VP of IT)", "Business owner / product owner",
    "Project manager / program manager", "Finance / procurement",
    "Compliance / security / risk officer", "None",
  ],
  "External/Vendor/Partner Stakeholders": [
    "Technology vendors (network, automation platform, cloud)",
    "Implementation / consulting partners", "Regulatory bodies / auditors", "None",
  ],
};

// ── Categories (2026-12-04) ─────────────────────────────────────
// A short, standard list of network-infrastructure work types. Required,
// no free text. Replaces the two-level ITIL tree below, which is kept only
// so older submissions keep loading, filtering and coloring correctly.
export const NAF_CATEGORIES = [
  "Configuration & Provisioning",
  "Software Lifecycle & Upgrades",
  "Validation & Compliance",
  "Monitoring & Observability",
  "Troubleshooting & Incident Response",
  "Inventory & Documentation",
  "Security & Access",
  "Capacity & Performance",
] as const;
export type NafCategory = (typeof NAF_CATEGORIES)[number];

export const NAF_CATEGORY_DEFINITIONS: Record<NafCategory, string> = {
  "Configuration & Provisioning":
    "Making changes: generating and pushing configuration, onboarding devices, turning up services, and workflow/self-service automation that changes the network.",
  "Software Lifecycle & Upgrades":
    "OS/firmware upgrades and patching, image management, and end-of-life/lifecycle tracking.",
  "Validation & Compliance":
    "Proving the network is right: drift detection, pre/post-change checks, compliance against standards, lab or digital-twin testing, and regression tests.",
  "Monitoring & Observability":
    "Seeing what the network is doing: telemetry and state collection, alerting, event correlation, dashboards, and anomaly detection.",
  "Troubleshooting & Incident Response":
    "Fixing what's broken: alert triage, diagnostic data collection, runbooks, root cause analysis, and service restoration.",
  "Inventory & Documentation":
    "Knowing what you have: discovery, inventory and source-of-truth sync, topology mapping, config backups, and generated documentation or reports.",
  "Security & Access":
    "Security policy, firewall rules, segmentation, access control/NAC, certificates, and secure-configuration checks.",
  "Capacity & Performance":
    "Utilization, latency/loss and throughput analysis, growth forecasting, and capacity planning and reporting.",
};

/**
 * Neutral grey/slate accent per category (catalog card border + chip).
 * Color is reserved for the NAF framework blocks, so categories use greys
 * and rely on their labels (same rule the ITIL ramp followed).
 */
export const NAF_CATEGORY_COLORS: Record<NafCategory, string> = {
  "Configuration & Provisioning": "#D3DAE3",
  "Software Lifecycle & Upgrades": "#BCC5D1",
  "Validation & Compliance": "#A5B0BF",
  "Monitoring & Observability": "#8E9BAD",
  "Troubleshooting & Incident Response": "#77869B",
  "Inventory & Documentation": "#6E7B8E",
  "Security & Access": "#647389",
  "Capacity & Performance": "#526077",
};

/**
 * Every category value an earlier version could have saved -> its new
 * category. Stored values are never rewritten; this is used to display,
 * filter and color older submissions. Old ITIL practice names (and their
 * pre-2026-07 aliases) are included so the itil_category fallback works.
 */
export const LEGACY_CATEGORY_MAP: Record<string, NafCategory> = {
  // Configuration & Provisioning
  "Configuration Changes": "Configuration & Provisioning",
  "Configuration Generation": "Configuration & Provisioning",
  "Device Onboarding": "Configuration & Provisioning",
  "Intent-Based Automation": "Configuration & Provisioning",
  "Orchestration and Workflow Automation": "Configuration & Provisioning",
  "Self-Service Tools": "Configuration & Provisioning",
  "Cloud and Hybrid Network Integration": "Configuration & Provisioning",
  "Maintenance Window Planning": "Configuration & Provisioning",
  "Configuration Management": "Configuration & Provisioning",
  "Change Enablement": "Configuration & Provisioning",
  "Change Management ITIL4/5": "Configuration & Provisioning",
  // Software Lifecycle & Upgrades
  "Software Upgrades": "Software Lifecycle & Upgrades",
  // Validation & Compliance
  "Configuration Drift Detection": "Validation & Compliance",
  "State Verification and Compliance": "Validation & Compliance",
  "Pre-Change Impact Analysis": "Validation & Compliance",
  "Change Risk Assessment": "Validation & Compliance",
  "Change Validation and Rollback": "Validation & Compliance",
  "Pre-Change Data Collection": "Validation & Compliance",
  "Post-Change Validation": "Validation & Compliance",
  "Peer Validation": "Validation & Compliance",
  "End User Testing": "Validation & Compliance",
  "Baseline Comparison": "Validation & Compliance",
  "Network Lab and Digital Twin/Cousin Testing": "Validation & Compliance",
  "Lab Validation": "Validation & Compliance",
  "Pre-Change Testing": "Validation & Compliance",
  "Post-Change Testing": "Validation & Compliance",
  "Automated Test Suites": "Validation & Compliance",
  "Regression Testing": "Validation & Compliance",
  "Failure Scenario Testing": "Validation & Compliance",
  "Design Validation": "Validation & Compliance",
  "Service Validation and Testing": "Validation & Compliance",
  // Monitoring & Observability
  "Observability": "Monitoring & Observability",
  "Telemetry Collection": "Monitoring & Observability",
  "Show Command Collection": "Monitoring & Observability",
  "Event Correlation": "Monitoring & Observability",
  "Alerting and Notification": "Monitoring & Observability",
  "Synthetic Testing": "Monitoring & Observability",
  "Network Health Dashboards": "Monitoring & Observability",
  "Log and Metric Analysis": "Monitoring & Observability",
  "Anomaly Detection": "Monitoring & Observability",
  "Network State Summary": "Monitoring & Observability",
  "Monitoring and Event Management": "Monitoring & Observability",
  "Monitoring/Observability ITIL4/5": "Monitoring & Observability",
  // Troubleshooting & Incident Response
  "Incident Response": "Troubleshooting & Incident Response",
  "Monitoring and Troubleshooting": "Troubleshooting & Incident Response",
  "Alert Triage": "Troubleshooting & Incident Response",
  "Outage Detection": "Troubleshooting & Incident Response",
  "Service Restoration": "Troubleshooting & Incident Response",
  "Escalation Support": "Troubleshooting & Incident Response",
  "Packet Capture and Log Collection": "Troubleshooting & Incident Response",
  "Runbook Automation": "Troubleshooting & Incident Response",
  "Diagnostic Data Collection": "Troubleshooting & Incident Response",
  "Incident Reporting and Documentation": "Troubleshooting & Incident Response",
  "Root Cause Analysis": "Troubleshooting & Incident Response",
  "Application Connectivity": "Troubleshooting & Incident Response",
  "Recurring Issue Detection": "Troubleshooting & Incident Response",
  "Known Error Documentation": "Troubleshooting & Incident Response",
  "Post-Incident Review": "Troubleshooting & Incident Response",
  "Incident Management": "Troubleshooting & Incident Response",
  "Incident Management ITIL4/5": "Troubleshooting & Incident Response",
  "Problem Management": "Troubleshooting & Incident Response",
  "Troubleshooting - Problem Management ITIL4/5": "Troubleshooting & Incident Response",
  // Inventory & Documentation
  "Network Inventory and Discovery": "Inventory & Documentation",
  "Device and Interface Inventory": "Inventory & Documentation",
  "Topology and Dependency Mapping": "Inventory & Documentation",
  "Configuration Backup and Versioning": "Inventory & Documentation",
  "Source of Truth Integration": "Inventory & Documentation",
  "Configuration Explanation": "Inventory & Documentation",
  "Inventory and Configuration Reporting": "Inventory & Documentation",
  "Configuration Summary and Documentation": "Inventory & Documentation",
  "Text Summary": "Inventory & Documentation",
  "Service Configuration Management": "Inventory & Documentation",
  "Configuration Management ITIL4/5": "Inventory & Documentation",
  // Security & Access
  "Security Policy Management": "Security & Access",
  "Policy and Security Management": "Security & Access",
  "Access Control Validation": "Security & Access",
  "Segmentation Compliance": "Security & Access",
  "Firewall Rule Review": "Security & Access",
  "NAC and Device Profiling": "Security & Access",
  "Vulnerability Exposure Review": "Security & Access",
  "Certificate and Crypto Validation": "Security & Access",
  "Secure Configuration Compliance": "Security & Access",
  "Information Security Management": "Security & Access",
  "Information Security Management ITIL4/5": "Security & Access",
  // Capacity & Performance
  "Bandwidth Utilization": "Capacity & Performance",
  "Interface Error Analysis": "Capacity & Performance",
  "Wireless Capacity Planning": "Capacity & Performance",
  "WAN Performance Analysis": "Capacity & Performance",
  "Latency and Packet Loss Analysis": "Capacity & Performance",
  "Throughput Testing": "Capacity & Performance",
  "Growth Forecasting": "Capacity & Performance",
  "Capacity Reporting": "Capacity & Performance",
  "Capacity and Performance Management": "Capacity & Performance",
  "Capacity Management ITIL4/5": "Capacity & Performance",
};

export function isNafCategory(v: string): v is NafCategory {
  return (NAF_CATEGORIES as readonly string[]).includes(v);
}

/**
 * The effective (new) category for any stored record: the stored value if
 * it's current, else its legacy mapping, else the mapping of its stored ITIL
 * practice. "" = can't tell (old free-text "Other" values).
 */
export function categoryOf(category: string | null | undefined, itilCategory?: string | null): NafCategory | "" {
  const c = (category ?? "").trim();
  if (isNafCategory(c)) return c;
  if (LEGACY_CATEGORY_MAP[c]) return LEGACY_CATEGORY_MAP[c];
  const i = (itilCategory ?? "").trim();
  return LEGACY_CATEGORY_MAP[i] ?? "";
}

// ── LEGACY: two-level ITIL categories (2026-07-05 → 2026-12-04) ──────
// No longer asked. Kept for loading/mapping older submissions only.
// Level 1: ITIL 4/5 practice (required). Level 2: common category beneath it
// (required; Other + free text supported). CATEGORY_TREE is the curated
// mapping — DRAFT grouping, adjust as community feedback arrives.
export type CategoryMetadata = {
  framework?: "ITIL";
  frameworkVersion?: "ITIL 4" | "ITIL 5" | "ITIL 4 / ITIL 5 aligned";
  practiceType?: "Service Management" | "General Management" | "Technical Management";
};

export const CATEGORY_TREE: Record<string, string[]> = {
  "Service Configuration Management": [
    "Network Inventory and Discovery",
    "Device and Interface Inventory",
    "Topology and Dependency Mapping",
    "Configuration Backup and Versioning",
    "Configuration Drift Detection",
    "State Verification and Compliance",
    "Source of Truth Integration",
    "Intent-Based Automation",
    "Network State Summary",
    "Configuration Explanation",
    "Inventory and Configuration Reporting",
    "Configuration Summary and Documentation",
  ],

  "Change Enablement": [
    "Software Upgrades",
    "Device Onboarding",
    "Configuration Changes",
    "Configuration Generation",
    "Pre-Change Impact Analysis",
    "Change Risk Assessment",
    "Maintenance Window Planning",
    "Orchestration and Workflow Automation",
    "Change Validation and Rollback",
    "Self-Service Tools",
    "Cloud and Hybrid Network Integration",
    "Pre-Change Data Collection",
    "Post-Change Validation"
  ],

  "Incident Management": [
    "Incident Response",
    "Monitoring and Troubleshooting",
    "Alert Triage",
    "Outage Detection",
    "Service Restoration",
    "Escalation Support",
    "Packet Capture and Log Collection",
    "Runbook Automation",
    "Diagnostic Data Collection",
    "Incident Reporting and Documentation",
  ],

  "Problem Management": [
    "Root Cause Analysis",
    "Application Connectivity",
    "Peer Validation",
    "End User Testing",
    "Recurring Issue Detection",
    "Known Error Documentation",
    "Post-Incident Review",
    "Baseline Comparison",
  ],

  "Monitoring and Event Management": [
    "Observability",
    "Telemetry Collection",
    "Show Command Collection",
    "Event Correlation",
    "Alerting and Notification",
    "Synthetic Testing",
    "Network Health Dashboards",
    "Log and Metric Analysis",
    "Anomaly Detection",
  ],

  "Capacity and Performance Management": [
    "Bandwidth Utilization",
    "Interface Error Analysis",
    "Wireless Capacity Planning",
    "WAN Performance Analysis",
    "Latency and Packet Loss Analysis",
    "Throughput Testing",
    "Growth Forecasting",
    "Capacity Reporting",
  ],

  "Information Security Management": [
    "Security Policy Management",
    "Policy and Security Management",
    "Access Control Validation",
    "Segmentation Compliance",
    "Firewall Rule Review",
    "NAC and Device Profiling",
    "Vulnerability Exposure Review",
    "Certificate and Crypto Validation",
    "Secure Configuration Compliance",
  ],

  "Service Validation and Testing": [
  "Network Lab and Digital Twin/Cousin Testing",
  "Lab Validation",
  "Pre-Change Testing",
  "Post-Change Testing",
  "Automated Test Suites",
  "Regression Testing",
  "Failure Scenario Testing",
  "Design Validation",
],
};

export const CATEGORY_METADATA: Record<keyof typeof CATEGORY_TREE, CategoryMetadata> = {
  "Service Configuration Management": {
    framework: "ITIL",
    frameworkVersion: "ITIL 4 / ITIL 5 aligned",
    practiceType: "Service Management",
  },
  "Change Enablement": {
    framework: "ITIL",
    frameworkVersion: "ITIL 4 / ITIL 5 aligned",
    practiceType: "Service Management",
  },
  "Incident Management": {
    framework: "ITIL",
    frameworkVersion: "ITIL 4 / ITIL 5 aligned",
    practiceType: "Service Management",
  },
  "Problem Management": {
    framework: "ITIL",
    frameworkVersion: "ITIL 4 / ITIL 5 aligned",
    practiceType: "Service Management",
  },
  "Monitoring and Event Management": {
    framework: "ITIL",
    frameworkVersion: "ITIL 4 / ITIL 5 aligned",
    practiceType: "Service Management",
  },
  "Capacity and Performance Management": {
    framework: "ITIL",
    frameworkVersion: "ITIL 4 / ITIL 5 aligned",
    practiceType: "Service Management",
  },
  "Information Security Management": {
    framework: "ITIL",
    frameworkVersion: "ITIL 4 / ITIL 5 aligned",
    practiceType: "Service Management",
  },
};

export const ITIL_CATEGORIES = Object.keys(CATEGORY_TREE);

/** Flat, de-duplicated list of every common category across all ITIL
 * practices — used for the Category picker now that Category is selected
 * first and ITIL Category is silently derived from it. */
export const ALL_CATEGORIES = Object.values(CATEGORY_TREE).flat();

/**
 * Stable accent shade per ITIL practice — a NEUTRAL grey/slate ramp only.
 * Color is reserved for the NAF framework blocks (INNER_SECTIONS); even muted
 * hues read as "desaturated framework colors" because incomplete puzzle
 * pieces render desaturated. ITIL practices therefore use greys, light→dark
 * in tree order, and rely on their labels for identification.
 */
export const ITIL_COLORS: Record<string, string> = {
  "Service Configuration Management": "#D3DAE3",
  "Change Enablement": "#BCC5D1",
  "Incident Management": "#A5B0BF",
  "Problem Management": "#8E9BAD",
  "Monitoring and Event Management": "#77869B",
  "Capacity and Performance Management": "#647389",
  "Information Security Management": "#526077",
  "Service Validation and Testing": "#6E7B8E",
};

/**
 * Legacy ITIL parent names (pre-2026-07-05 exports) -> current practice names.
 * When a legacy export stored one of these in `category`, it is promoted to
 * itil_category (and the common category left for the user to pick).
 */
export const LEGACY_ITIL_ALIASES: Record<string, string> = {
  "Configuration Management ITIL4/5": "Service Configuration Management",
  "Change Management ITIL4/5": "Change Enablement",
  "Incident Management ITIL4/5": "Incident Management",
  "Troubleshooting - Problem Management ITIL4/5": "Problem Management",
  "Monitoring/Observability ITIL4/5": "Monitoring and Event Management",
  "Capacity Management ITIL4/5": "Capacity and Performance Management",
  "Information Security Management ITIL4/5": "Information Security Management",
};

/** Legacy leaf categories that no longer exist in the tree -> their parent. */
export const LEGACY_LEAF_PARENT: Record<string, string> = {
  "Text Summary": "Service Configuration Management",
  "Configuration Management": "Service Configuration Management",
};

/** Reverse lookup: common category -> its ITIL parent (legacy derivation). */
export function itilParentOf(category: string): string {
  for (const [itil, cats] of Object.entries(CATEGORY_TREE)) {
    if (cats.includes(category)) return itil;
  }
  if (LEGACY_LEAF_PARENT[category]) return LEGACY_LEAF_PARENT[category];
  // legacy exports sometimes stored the ITIL value itself in `category`
  if (ITIL_CATEGORIES.includes(category)) return category;
  if (LEGACY_ITIL_ALIASES[category]) return LEGACY_ITIL_ALIASES[category];
  return "";
}

// ── Deployment strategies (deployment_strategies.yml keys) ──────
export const DEPLOYMENT_STRATEGIES = [
  "Canary", "BlueGreen", "Recreate", "RollingUpdate", "A/BTesting",
  "Shadow", "Ramped", "InfrastructureAsCode", "ImmutableInfrastructure",
  "FeatureToggle", "Pilot Program",
];

// ── Risk-of-not-moving-forward standard reasons ─────────────────
export const STANDARD_RISK_REASONS = [
  "We are not improving the way our customers interact with us for service provisioning",
  "We are not improving the speed and quality of our service provisioning",
  "We are not meeting feature or service demands from our customers",
  "We will continue to pay for 3rd party support for this task",
  "This task will continue to be executed individually in an inconsistent and ad-hoc manner with varying degrees of success and documentation",
  "This task will continue to take far longer than it should resulting in poor customer satisfaction",
  "We risk continuing to add technical debt to the logical infrastructure",
];

// ── Dependencies & external interfaces checklist ────────────────
export interface DepDef { label: string; details: boolean; help?: string; defaultDetails?: string }
export const DEPENDENCY_DEFS: DepDef[] = [
  { label: "Network Infrastructure", details: false,
    help: "The automation will act on some or all of the organization's network infrastructure (switches, appliances, routers, etc.)." },
  { label: "Network Controllers", details: true },
  { label: "Revision Control system", details: true, defaultDetails: "GitHub",
    help: "e.g. GitHub, GitLab, Bitbucket" },
  { label: "ITSM/Change Management System", details: true },
  { label: "Authentication System", details: true },
  { label: "IPAMS Systems", details: true },
  { label: "Inventory Systems", details: true,
    help: "Source of truth/CMDB/inventory (e.g., NetBox, InfraHub, ServiceNow CMDB). What data do you read/write?" },
  { label: "Design Data/Intent Systems", details: true,
    help: "Systems holding golden intent or design models (InfraHub, Custom DB)." },
  { label: "Observability System", details: true,
    help: "Telemetry/monitoring/logs/traces (e.g., SuzieQ, Prometheus)." },
  { label: "Vendor Tool/Management System", details: true,
    help: "(e.g., Cisco DNAC, Wireless Controllers, Miraki, Arista CVP, Aruba Central, Juniper Apstra)." },
];

// ── Staffing & timeline ─────────────────────────────────────────
// Software source (stored at `timeline.build_buy`): WHERE the software comes
// from, independent of who implements it (that's the delivery team above).
export const SOFTWARE_SOURCE_OPTIONS: { value: string; hint: string }[] = [
  { value: "Build", hint: "Custom code and/or open-source tools" },
  { value: "Buy", hint: "A commercial product or platform" },
  { value: "Hybrid", hint: "A commercial platform plus custom integration or code" },
];
/**
 * Values written by earlier wizard versions. They still load and validate
 * unchanged (never rewritten on load). `alias` lets the form show an
 * unambiguous legacy value as its current equivalent; values without an
 * alias mixed "who builds" into "build vs. buy", so the form asks the user
 * to pick a software source instead of guessing.
 */
export const LEGACY_BUILD_BUY: { value: string; alias?: string }[] = [
  { value: "Build In-House", alias: "Build" },
  { value: "Build with Professional Services or other external resources (Buy)" },
];
/** Every accepted `timeline.build_buy` value (current + legacy). */
export const BUILD_BUY_OPTIONS = [
  ...SOFTWARE_SOURCE_OPTIONS.map((o) => o.value),
  ...LEGACY_BUILD_BUY.map((o) => o.value),
];
export const HOLIDAY_REGIONS = [
  "None", "United States", "Canada", "United Kingdom", "Germany", "India", "Australia",
];
export const DEFAULT_MILESTONES = [
  { name: "Planning", duration_bd: 5 },
  { name: "Design", duration_bd: 10 },
  { name: "Build", duration_bd: 10 },
  { name: "Test", duration_bd: 5 },
  { name: "Pilot", duration_bd: 5 },
  { name: "Production Rollout", duration_bd: 10 },
];

/** Default title placeholder — used by the completion predicate. */
export const DEFAULT_TITLE = "My new network automation project";

/** Default milestone template names (Staffing & Timeline completion check). */
export const DEFAULT_MILESTONE_NAMES = new Set([
  "Planning", "Design", "Development & Testing",
  "Build", "Test", "Pilot", "Production Rollout",
]);
