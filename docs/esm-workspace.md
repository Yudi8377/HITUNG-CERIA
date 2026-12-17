# ESM: department-specific workspaces and Accounting v1

Status: operational foundation, **not a certified complete enterprise suite or commercial release**. No example companies, stock balances, staff salaries, fiscal accounts or transactions are seeded. Access: `/ruang/pengembang/` (authenticated; permissions verified server-side).

## Menu acceptance matrix

Every menu now has its own creation action, field groups, business labels, register columns and department views. `workspace-app/esm/profiles.js` is the presentation contract; server-owned schemas still validate all document data. The previous one-size-fits-all identity/details/budget editor has been removed. Irrelevant generic budget/currency/reason fields are no longer universally required. Existing payload values are preserved on edit, not deleted by the new layout.

| Menu | Context-specific form | Registers / working views |
|---|---|---|
| ERP | Work order identity, requesting unit, implementation/procurement type, vendor, start/due dates, quantity/unit, deliverable, SLA, dependencies and job budget | Work-order register, schedule, procurement/vendor view |
| CRM | Account/school, segment, source, territory, contact role, needs, opportunity stage, probability, expected value/close, next action/date, loss reason | Opportunity register, pipeline, follow-up agenda |
| HRD & Payroll | Employee code, job, employment relation/contract dates, department, work days, pay period, base/allowance/deduction and HR evidence | Employment register, contracts, component payroll recap (not statutory payslips or bank payouts) |
| Accounting requests | Counterparty, invoice/due dates, terms, proposed accounts/amounts, tax/reconciliation evidence | Request register, separate from posting engine below |
| Inventory | SKU/item, warehouse, unit, receipt/issue/adjustment, quantity, cost, source reference and inspection | Warehouse-document register, movements, inspection (not posted stock balances) |
| Product | Module hierarchy/version, age, curriculum, objectives/themes/languages, dependencies, child safety, licensing, acceptance criteria | Product register, release-readiness matrix, curriculum mapping |
| Schools/Tenants | School code/registry/foundation, address/region, contact role, onboarding owner, seats, service dates, curriculum/package/customization/privacy | Onboarding register, service/capacity plan, tenant/privacy needs (not automatic activation) |
| Sales | Sales ID/name, manager, territory, target period/value, commission rate/basis, exclusions, clawback and payment terms | Assignment register, territory targets, commission policies (not calculated payouts) |
| Management | Strategic initiative/KPI owner, period, objective/indicator, baseline/target/actual, budget, dependencies, risk and next review | Plan register, KPI scorecard, evaluation agenda |
| Package requests | Existing school-to-developer package request with school/package/needs and server review | Separate school service queue; no accounting/HR form and no automatic package activation |

Department views explicitly use the currently loaded server register: **maximum 200 records per search**, not uncapped totals. Search now matches all payload fields, including SKU, employee ID, school or pipeline details. Document workflow continues to enforce ownership, optimistic revisions, submission completeness, independent review, immutable submitted/approved records and audit.

## Accounting: genuine separate posted journal data

Additive migration order on a fresh test environment:

1. Existing trial/operator foundation (`school-trials.sql`) and package workflow as documented separately.
2. `esm-workspace.sql` — original document system.
3. `esm-department-profiles.sql` — retire irrelevant required inputs and improve field search; generated reproducibly with `node scripts/build-esm-profiles.js`.
4. `esm-accounting.sql` — isolated accounting accounts/periods/journals/lines/audit and permission-checked RPCs.

Do not replay initial migrations blindly on an existing database. These additions do not modify learner progress, trial dates, existing licenses, school memberships, APK identity or signing.

Accounting submodules:

- **Bagan akun**: company-created unique account code/name and asset/liability/equity/revenue/expense classification. No hardcoded example balance or opening transaction.
- **Jurnal umum**: fiscal periods with non-overlapping dates; 2–100 lines with actual account foreign keys; whole non-negative IDR debit/credit; one side per line; balanced positive totals; transaction date must belong to an open period. Creation is atomic, including audit. Amount cap per journal: IDR 1 quadrillion.
- **Independent posting**: read all journal lines, evidence reference and audit before posting. Explicit `accounting.review` permission, different identity from author, 20–1500-character evidence. Operator write access does not imply reviewer access. Repeated/self posting is denied. A saved balanced draft is not a posted journal.
- **Draft cancellation**: author with write access or accounting reviewer can void a draft with evidence; nothing is deleted. Posted journals cannot be voided/edited via application RPCs. Correct posted data with separately documented opposite-side journals; automatic linked reversals are not implemented.
- **Period close**: requires both accounting write/review rights, an open period, evidence and no remaining drafts. Creation/posting lock the period; closed periods reject new journals/posting. Reopening is not offered.
- **Buku besar**: selected account, date range, opening balance, dated posted movements, running signed debit-minus-credit balance and closing balance. Draft/void journals are excluded.
- **Neraca saldo**: all company accounts, opening balance, period debits/credits, debit/credit closing columns and total difference. Includes balances from earlier posted journals; report does not assume the requested first day is the start of company history.
- **Register & rekap pajak**: posted tax-line classification (PPN input/output, PPh withheld/collected), manually supplied DPP/effective rate/nominal. Server checks rounded base × rate equals amount and actual tax line debit/credit. Tax report preserves debit/credit direction, not an assumed statutory tax payable. Rate and legal treatment must be reviewed by a qualified tax officer. **Not SPT, e-Faktur, bukti potong, DJP/Coretax integration, legal filing or automatic rate determination.** Tax identifiers and source evidence remain in the organization's controlled records; this is not a complete tax compliance product.

Rendered accounting reports can be downloaded as UTF-8 CSV, with date scope and export timestamp. Formula-like text cells are escaped to reduce spreadsheet injection risk. Downloaded copies cannot be remotely revoked.

Report ranges are limited to 367 inclusive days and 5,000 matching posted lines. Over-limit results fail explicitly; no silently truncated ledger. Monetary report sums travel as decimal integer strings and render with BigInt, avoiding JavaScript floating-point rounding. Journal register is 200 most recent journals and labeled as such; all posted journals still feed the report calculations.

Single company, IDR only; `entity` labels in document forms are **not tenant/company authorization boundaries**. No multi-company consolidation, invoice aging/AP/AR allocation engine, cash transfer/bank feeds, fixed-asset depreciation, statutory financial statements, tax returns, payroll tax/BPJS calculation or stock-cost ledger is certified. Accounts cannot be renamed/deactivated in this version. Journal drafts cannot be revised: void and re-enter when necessary. Opening balances must be entered as balanced independently reviewed journals, not arbitrary balance edits.

## Authorization, deployment and readiness

All ESM/accounting tables have RLS enabled and no direct anon/authenticated table or sequence access. Security-definer RPCs use protected server permission checks with a fixed search path. No self-grant API, browser-owned records, simulated roles or private credentials are shipped. Department readers cannot access accounting without explicit company permissions. Journal/audit history is server-owned. Browser output is rendered as text, not document-controlled HTML. Forms/rows clear on logout/session invalidation; async accounting views are invalidated when leaving the module. Unsaved changes prompt before navigation. Logout remains visible in all module views.

Deploy developer workspaces on a separate internal origin for production: URL path separation on Pages is not origin isolation. SSO/MFA/security review, backup/restore drills, governance and independent business acceptance remain production gates.

Live additive migrations were applied without seeding company transactions or granting reviewer roles. Read-only authenticated operator checks confirmed accounting reports respond; live privilege checks confirmed RLS and no anon RPC/direct authenticated line writes. Live accounting accounts, periods and journals were empty at verification. **No accounting reviewers are assigned yet**: journal posting remains unavailable until the administrator appoints a real second authorized reviewer. This safeguard is intentional; do not fabricate reviewer accounts or make the author their own approver.

The old document-home flags `ledger_posting=false`, `payroll_payment=false`, `inventory_posting=false` describe the original document approval RPCs: document approval still never posts a journal, pays payroll or mutates stock. The separate `hc_acc_*` subsystem now supports explicit journal posting. `commercial_ready` stays false; the updated bundle declares `accountingLedger=true`, `financialPosting="independent-journal-only"`, `taxFiling=false`, `payrollPayment=false`, `inventoryPosting=false`.

## Verification and bundle

- `test/esm-workspace-db-test.js`: 71 original document authorization/validation checks.
- `test/esm-accounting-db-test.js`: 85 checks covering department-required schemas and actual submissions, COA/periods, balanced journals, tax validation, independent posting, posted-only reporting/opening balances, cancellation, close lock, immutable data, audit and access denial.
- `test/esm-workspace-browser-test.js`: all nine distinct forms/groups/field sets, department registers, accounting account/journal/ledger/trial/tax interfaces, line add/remove, safe text handling, server save/history mocks, mobile forms, three layouts and session clearing.
- `test/workspace-browser-test.js`: developer/school/teacher scopes and preserved school request workflow.

Browser tests use a mocked backend. PostgreSQL tests separately exercise real SQL functions. Neither is a real-password multi-user end-to-end production accounting acceptance test. Tax/legal accuracy and physical-device acceptance are not claimed.

The structured delivery folder/ZIP includes these migrations, frontend, guide and the same three preview APKs. No native APK identity or progress migration is changed by this update. Keep installed apps/progress. Bundle remains preview/integration, not a commercial ERP certification.
