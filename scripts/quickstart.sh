#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="143"
SKILL_SLUG="dvo-disaster-recovery-multi-region"
REPO_URL="https://github.com/vbc-official/dvo-disaster-recovery-multi-region.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "RPO & RTO Targets" "Maximum tolerable data loss (RPO) and maximum tolerable downtime (RTO) per tier."
  printf '  - %s: %s\n' "Primary & DR Regions" "Cloud provider, primary region, and compliant secondary DR region."
  printf '  - %s: %s\n' "Stateful Systems" "Databases, object storage, message queues, secrets, and DNS/TLS dependencies."
  printf '  - %s: %s\n' "Budget & Complexity Bounds" "Acceptable standby cost multiplier (1.1x Pilot Light vs 2x Active-Active)."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Tiered RPO/RTO matrix and selected DR architecture diagram"
  printf '%s\n' "2. [ ] Cross-region immutable backup and replication configuration"
  printf '%s\n' "3. [ ] Region-independent IaC/GitOps and DNS failover configuration"
  printf '%s\n' "4. [ ] Tested failover/failback runbook with measured drill RPO/RTO results"
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
