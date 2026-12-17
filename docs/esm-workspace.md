# Enterprise System Management — document workbench

## Delivered scope

The developer workspace at `/ruang/pengembang/` is an authenticated sidebar/table/form workbench, not the public enterprise demo. No fake companies, revenue, payroll or inventory balances are seeded. Nine schema-backed areas:

- ERP: implementation, procurement and operations documents; quantities, dates, vendor references, deliverables and SLA.
- CRM: school/account opportunities, pipeline stage, probability, next action and follow-up.
- HRD & Payroll: proposed employee/contract/payroll documents, amounts and review notes. No personal ID or bank-account collection.
- Accounting: invoice/payment/memo/reconciliation proposals, proposed debit/credit accounts and balanced amounts.
- Inventory: SKU, warehouse, proposed receipt/issue/adjustment, quantity, unit cost and inspection. Not a posted stock ledger.
- Product/module specifications; school onboarding proposals; sales/commission policy; management plans.

Each area has a server register, search/status filters (max 200 results per request), detailed field groups, draft save, submit, independent approve/return, archive and server audit history. Dashboard metrics count permitted documents, not financial business results. A school-onboarding document does not create a tenant. A catalog approval does not release learning content.

## Security and persistence

`supabase/esm-workspace.sql` adds isolated ESM schema/roles/documents/audit tables and RPCs after the trial operator foundation. It does not change legacy teachers, students, licenses, family reports or school trial state. Operator identities previously designated by the user receive document read/write scope; reviewers must be assigned explicitly in `hc_esm_roles`. School users do not inherit company access. There is no role simulator, browser-owned records or automatic role grant from email/domain.

Direct table access is denied to anon/authenticated. Security-definer RPCs verify module permissions and author ownership. Validation is server-side using protected field schemas: allowlisted keys, text types, length/number/date/select constraints, complete mandatory fields at submission, proposed debit/credit balance, payroll deduction bound, version and date ordering. JSON data is never executable. Code uniqueness is case-insensitive per module. Revisions prevent stale edits; submitted/approved/archived records are locked. Author cannot review own record even when assigned reviewer permission. Audit entries are append-only through RPCs, not browser-written.

This is a single-company document workspace, not a validated multi-company ERP/accounting platform. `entity` is a document label, not an isolation/security boundary. Do not treat it as a tenant selector. The superadmin can see company documents; departmental users need explicit least-privilege roles. Confidential HR/legal records still require organizational policies and acceptance before use. For production, host company workspace on an internal separate origin; Pages path separation is not origin isolation.

UI clears forms and rows on logout/hide/expiry, memory-only session, rejects stale async responses, uses textContent/DOM controls for untrusted document text. UI field labels are local display metadata; validation/permissions/status transitions are server-owned. Never put service role or private keys in a frontend or release bundle.

## What is NOT delivered as an engine

- No posted General Ledger, account chart integrity, fiscal close, bank reconciliation automation, tax filing or real cash movement.
- No statutory payroll/BPJS/PPh calculation, bank payout, payslip signing or attendance integration.
- No transactional stock ledger, reserved quantity, costing, serial/lot tracking, replenishment or negative-stock prevention for posted movements.
- No automatic contracts, commissions payout, tenant creation, subscriptions, school device entitlement activation or accounting integrations.
- Company SSO/MFA requirements, independent security assessment, backup/restore drills, multi-company and production legal acceptance are not certified.

Approval means **document approval**, not financial posting or stock/payroll execution. `commercial_ready`, `ledger_posting`, `payroll_payment` and `inventory_posting` remain false. This is a concrete ESM foundation, not a claim of parity with mature commercial ERP suites.

## Verification and delivery

`test/esm-workspace-db-test.js`: 71 PostgreSQL checks spanning all 9 modules, server schemas, module RBAC, ownership/revisions, independent review, immutable states, audit and posting-disabled flags. `test/esm-workspace-browser-test.js`: all 9 registers/forms, 11 sidebar entries, no duplicate controls, mocked save/history, text injection safety, 3 viewport sizes, no local data persistence and session clearing. Mock browser tests are not real-password end-to-end Auth verification.

Additive migrations deployed to the existing project; authenticated-role read-only probe verifies 9 authorized modules for the designated developer and zero seeded documents, with all posting flags false. No employee/school transactions were fabricated to decorate the dashboard. The existing commercial-readiness gates still apply.

The updated structured bundle includes the ESM frontend and migration, alongside the same three preview APKs. It is still explicitly preview/integration, not a commercial release. Keep installed APKs and progress; no native migration or signing changes in this ESM update.
