# Multi-Region Disaster Recovery Planning for RPO and RTO Targets (Lập kế hoạch phục hồi thảm họa đa vùng theo mục tiêu RPO và RTO)

> **Category / Danh mục:** Cloud, DevOps & Platform | **Repository:** `vbc-official/dvo-disaster-recovery-multi-region` | **License:** MIT

- **EN:** Architects and tests disaster recovery strategies (Backup & Restore, Pilot Light, Warm Standby, Active-Active) aligned to explicit RPO and RTO SLAs.
- **VI:** **Lập kế hoạch phục hồi thảm họa đa vùng theo mục tiêu RPO và RTO** - Thiết kế và diễn tập chiến lược phục hồi thảm họa (Backup & Restore, Pilot Light, Warm Standby, Active-Active) bám sát cam kết SLA về RPO và RTO.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Multi-Region Disaster Recovery Planning for RPO and RTO Targets** (**Lập kế hoạch phục hồi thảm họa đa vùng theo mục tiêu RPO và RTO**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Defining business continuity plans for regional cloud outages, ransomware, or accidental data deletion.
- Compliance or enterprise customer contracts require documented RPO/RTO targets and annual DR drill evidence.
- Current backups exist in the same region or account, leaving systems vulnerable to regional or account-level compromise.

**Sample Prompts (EN / VI):**
- *"Use `dvo-disaster-recovery-multi-region` to execute Multi-Region Disaster Recovery Planning for RPO and RTO Targets for my current project."*
- *"Áp dụng skill `dvo-disaster-recovery-multi-region` (Lập kế hoạch phục hồi thảm họa đa vùng theo mục tiêu RPO và RTO) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Multi-Region Disaster Recovery Planning for RPO and RTO Targets."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Choose the simplest DR architecture (Backup/Restore, Pilot Light, Warm Standby, Active-Active) that satisfies RPO/RTO without unnecessary multi-region complexity.
- Store backups cross-region and immutable (Object Lock / WORM) in an isolated backup account to survive credential compromise.
- An untested backup or failover plan is not a DR plan; schedule automated restore tests and periodic GameDays.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **RPO & RTO Targets** | Maximum tolerable data loss (RPO) and maximum tolerable downtime (RTO) per tier. |
| **Primary & DR Regions** | Cloud provider, primary region, and compliant secondary DR region. |
| **Stateful Systems** | Databases, object storage, message queues, secrets, and DNS/TLS dependencies. |
| **Budget & Complexity Bounds** | Acceptable standby cost multiplier (1.1x Pilot Light vs 2x Active-Active). |

**Sample JSON Payload (`input.json`):**
```json
{
  "RPO & RTO Targets": "<Maximum tolerable data loss (RPO) and maximum to>",
  "Primary & DR Regions": "<Cloud provider, primary region, and compliant se>",
  "Stateful Systems": "<Databases, object storage, message queues, secre>",
  "Budget & Complexity Bounds": "<Acceptable standby cost multiplier (1.1x Pilot L>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Classify Workloads and Map RPO/RTO Tiers
  - Assign Tier-0 (auth, payments, core DB), Tier-1 (main app), and Tier-2 (analytics/internal) with explicit RPO/RTO.
  - Select matching DR pattern: Backup & Restore (hours), Pilot Light (15-60m), Warm Standby (minutes), or Active-Active (seconds).

### Step 2: Implement Cross-Region Replication and Immutable Backups
  - Enable cross-region read replicas/WAL archiving for databases and CRR (Cross-Region Replication) for object storage.
  - Configure immutable WORM backups (S3 Object Lock / Vault Lock) in a separate security-isolated account.

### Step 3: Automate DR Infrastructure and DNS Failover
  - Ensure Terraform/OpenTofu and GitOps pipelines can provision compute in the DR region without depending on primary-region control planes.
  - Configure Route53/Cloudflare health-checked DNS failover with low TTLs (30-60s) and automated TLS certs in DR.

### Step 4: Write Step-by-Step Failover and Failback Runbooks
  - Document exact promotion commands (e.g., promoting DB replica, updating DNS weights, verifying webhook/OAuth callbacks).
  - Document failback procedure to resync data before switching traffic back to the primary region.

### Step 5: Execute Automated Restore Tests and DR GameDays
  - Run automated weekly/monthly backup restore verification into an isolated sandbox and measure actual RTO.
  - Conduct scheduled DR failover drills, record actual RPO/RTO, and fix discovered single points of failure.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- 3-2-1-1-0 backup rule: 3 copies, 2 media/tiers, 1 offsite/cross-region, 1 immutable/air-gapped, 0 restore errors.
- DNS TTL for failover: set TTL <= 60 seconds on active failover records.
- Never store DR runbooks or Terraform state exclusively inside the primary region that could go down.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Assuming cross-region DB replication protects against accidental DROP TABLE (replication faithfully replays the DROP to DR; immutable point-in-time backups are required).
- [!] Forgetting external dependencies during failover: hardcoded OAuth callback URLs, IP allowlists at payment gateways, or missing secrets in the DR region.
- [!] Testing only DB restore while ignoring how long it takes to rebuild container images or provision capacity.

### Verification Checklist
- [ ] Tiered RPO/RTO matrix and selected DR architecture diagram
- [ ] Cross-region immutable backup and replication configuration
- [ ] Region-independent IaC/GitOps and DNS failover configuration
- [ ] Tested failover/failback runbook with measured drill RPO/RTO results

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/dvo-disaster-recovery-multi-region.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\dvo-disaster-recovery-multi-region` (Windows) or `~/.gemini/config/plugins/dvo-disaster-recovery-multi-region` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/dvo-disaster-recovery-multi-region/` into `.agents/skills/dvo-disaster-recovery-multi-region` or `.claude/skills/dvo-disaster-recovery-multi-region`.

### Repository Layout / Cấu trúc tệp
```text
dvo-disaster-recovery-multi-region/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/dvo-disaster-recovery-multi-region/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
