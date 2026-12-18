#!/usr/bin/env python3
"""Python runner and input validator for dvo-disaster-recovery-multi-region."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
