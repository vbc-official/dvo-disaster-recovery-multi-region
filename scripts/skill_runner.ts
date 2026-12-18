import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "143",
  "slug": "dvo-disaster-recovery-multi-region",
  "title": "Multi-Region Disaster Recovery Planning for RPO and RTO Targets",
  "description": "Architects and tests disaster recovery strategies (Backup & Restore, Pilot Light, Warm Standby, Active-Active) aligned to explicit RPO and RTO SLAs.",
  "category": "Cloud, DevOps & Platform",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "RPO & RTO Targets",
      "detail": "Maximum tolerable data loss (RPO) and maximum tolerable downtime (RTO) per tier."
    },
    {
      "field": "Primary & DR Regions",
      "detail": "Cloud provider, primary region, and compliant secondary DR region."
    },
    {
      "field": "Stateful Systems",
      "detail": "Databases, object storage, message queues, secrets, and DNS/TLS dependencies."
    },
    {
      "field": "Budget & Complexity Bounds",
      "detail": "Acceptable standby cost multiplier (1.1x Pilot Light vs 2x Active-Active)."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Classify Workloads and Map RPO/RTO Tiers",
      "actions": [
        "Assign Tier-0 (auth, payments, core DB), Tier-1 (main app), and Tier-2 (analytics/internal) with explicit RPO/RTO.",
        "Select matching DR pattern: Backup & Restore (hours), Pilot Light (15-60m), Warm Standby (minutes), or Active-Active (seconds)."
      ]
    },
    {
      "stepTitle": "Implement Cross-Region Replication and Immutable Backups",
      "actions": [
        "Enable cross-region read replicas/WAL archiving for databases and CRR (Cross-Region Replication) for object storage.",
        "Configure immutable WORM backups (S3 Object Lock / Vault Lock) in a separate security-isolated account."
      ]
    },
    {
      "stepTitle": "Automate DR Infrastructure and DNS Failover",
      "actions": [
        "Ensure Terraform/OpenTofu and GitOps pipelines can provision compute in the DR region without depending on primary-region control planes.",
        "Configure Route53/Cloudflare health-checked DNS failover with low TTLs (30-60s) and automated TLS certs in DR."
      ]
    },
    {
      "stepTitle": "Write Step-by-Step Failover and Failback Runbooks",
      "actions": [
        "Document exact promotion commands (e.g., promoting DB replica, updating DNS weights, verifying webhook/OAuth callbacks).",
        "Document failback procedure to resync data before switching traffic back to the primary region."
      ]
    },
    {
      "stepTitle": "Execute Automated Restore Tests and DR GameDays",
      "actions": [
        "Run automated weekly/monthly backup restore verification into an isolated sandbox and measure actual RTO.",
        "Conduct scheduled DR failover drills, record actual RPO/RTO, and fix discovered single points of failure."
      ]
    }
  ],
  "rules": [
    "3-2-1-1-0 backup rule: 3 copies, 2 media/tiers, 1 offsite/cross-region, 1 immutable/air-gapped, 0 restore errors.",
    "DNS TTL for failover: set TTL <= 60 seconds on active failover records.",
    "Never store DR runbooks or Terraform state exclusively inside the primary region that could go down."
  ],
  "pitfalls": [
    "Assuming cross-region DB replication protects against accidental DROP TABLE (replication faithfully replays the DROP to DR; immutable point-in-time backups are required).",
    "Forgetting external dependencies during failover: hardcoded OAuth callback URLs, IP allowlists at payment gateways, or missing secrets in the DR region.",
    "Testing only DB restore while ignoring how long it takes to rebuild container images or provision capacity."
  ],
  "checklist": [
    "Tiered RPO/RTO matrix and selected DR architecture diagram",
    "Cross-region immutable backup and replication configuration",
    "Region-independent IaC/GitOps and DNS failover configuration",
    "Tested failover/failback runbook with measured drill RPO/RTO results"
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
