#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function renderFullPlaybook(payload) {
  const val = validateInput(payload || {});
  const out = [
    `# Playbook: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `Ready: ${val.ready} (${val.readinessPercent}%)`,
    "",
    "## Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((s, i) => {
    out.push(`${i + 1}. ${s.stepTitle}`);
    s.actions.forEach((a) => out.push(`   - ${a}`));
  });
  out.push("", "## Rules");
  SKILL_SPEC.rules.forEach((r) => out.push(`- ${r}`));
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
