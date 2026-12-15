# Fluxwell Institute | Security and deployment review

14 December 2026 · Scope limited to the supplied Cloudflare setup package and an isolated local build

**Decision — Suitable for an isolated staging trial with synthetic data. Hold customer rollout.** No Cloudflare account, live database, provider configuration, active sessions, deployed bundle or Git history was accessed. Nothing was published. A passing local build cannot establish what currently runs at the experimental address.

## What changed

The supplied application uses React, TypeScript, Vinext and Cloudflare Workers with D1. It already had Google OAuth with PKCE, a one-time state, verified Google user information, hashed session tokens, role checks, encrypted connection settings, signed callbacks and domain tests. Two configured owners received institute administrator privileges. The API selected one database for staff, guardian and automation operations. Those assumptions did not support selling different modules to independent customers with a separate non-content platform administrator.

This build keeps the coaching application. It introduces a control database for access and one bound D1 database per institute. Only the server selects a staff member's binding. A stored workspace marker must match. Public paths take a workspace identifier and then require separate guardian, scheduler or provider proof for private operations. The identifier itself is public.

| Access | Authority |
|---|---|
| Platform administrator | One server-configured Google email, fluxwell0@gmail.com, plus an authenticator code. Can grant access on an unused provisioned workspace, renew pending grants, edit services, suspend, reactivate and revoke. No impersonation or institute content view. |
| Institute owner and admins | Manage their own staff and institute settings. Services still require workspace grants. |
| Counsellor, teacher, accountant | Existing role rules intersect with enabled modules. Shared records and timetable support the workflows. Teachers retain institute-wide academic scope. |
| Parent | Public course enquiry where enabled. Private records require a current guardian link or derived cookie in that institute. |
| Background integrations | Per-workspace vault, signed webhooks or bearer key, applicable module and active status. |

**Product choice to confirm.** Students, guardians, courses, timetable and role-appropriate settings are shared essentials. Admissions and trials, attendance, fees and receipts, examinations and automation are five switchable services. Disabling all five leaves the shared essentials. Suspend the workspace to block access. Automated reminders and online fee links depend on automation in addition to their source module. Course catalogue prices remain part of the catalogue. Billing stays manual.

The invitation is a pending verified-email authorisation, valid for seven days. Send the common sign-in URL privately. No invitation mail is sent automatically. First eligible login binds the Google subject. A second subject cannot consume the same invitation. The institute owner identity cannot be replaced in the platform UI. Revoked workspaces retain their data and identifiers. No self-service registration was added.

## Findings and limits

Severity is engineering priority for customer use. It does not imply exploitation or exposure of the public experiment.

| Priority | Finding and response | Remaining evidence needed |
|---|---|---|
| Critical | The original dependency scan returned five critical findings. Pinning updated framework, runtime and transitive versions cleared all reported advisories in this lockfile. | Confirm the actual deployed build and repeat scans before each release. |
| High | Single-database routing and unrestricted institute owner scope could not enforce the requested customer boundaries. Introduced server-side membership, separate D1 bindings, module checks, a restricted platform directory and MFA. | Independently verify real Google callbacks, MFA provisioning, two test institutes and Cloudflare permissions on staging. |
| High | The supplied ZIP contains migration/records.sql and authentication backups. No evidence establishes that the ZIP was publicly accessible. Both are excluded from this release. | Confirm what was uploaded. If the archive was public, restrict access, preserve access history and assess the affected records and any credentials immediately. |
| High | The original deployment state, historic secrets, backups and recovery permissions remain unknown. No Git repository was included. | Review the source repository and operational access, rotate any exposed secrets, rehearse a Cloudflare restore and reconcile outstanding work before migration. |
| High | Queue delivery can overlap a permission change. The new scheduler checks current grants at processing and delivery boundaries. Payment callbacks and dispatch are denied when disabled. | A provider may already have accepted a request. Verify concurrent suspension, provider retries and reconciliation for outstanding transactions. Old queued work may become eligible upon reactivation. |
| Medium | Guardian links were long-lived proof of access. New links expire server-side after 30 days. Legacy links without expiry fail closed. | Bearer links remain shareable. Verify the guardian before issuance and rotate compromised links. Logging out clears the cookie but cannot invalidate a copied link. |
| Medium | One membership per Google subject and email. Database provisioning remains an operator task. | Validate binding limits, per-request D1 query budgets and quotas under load. Add narrower teacher or multi-institute access only after policy review. |
| Medium | Shared Worker, backups, webhook services and exports are privileged. | Limit infrastructure roles, review Google workbook editors, agree retention and test deletion handling. Verify third-party data processing and consent. |
| Low | Local HTTP shows an origin warning. Some cross-module forms still rely on server denial or retained settings. | Test complete authenticated flows on mobile and desktop at the configured HTTPS address. |

## Security controls and checks

| Area | Implementation and evidence |
|---|---|
| Identity and passwords | Google performs password handling, verification and recovery. Fluxwell stores no Google password. The callback exchanges the code server-side and uses verified user information. Mocked provider tests covered success, mismatched state, expiry, replay, unverified identities and provider failures. Real account recovery remains untested. |
| Sessions | Host-only Secure, HttpOnly, SameSite=Lax staff cookie, 12-hour maximum, hashed server token, rotation and POST sign-out. Membership is re-read. Suspension and role changes invalidate sessions through control DB triggers. A session created before a service change sees new grants on the next request. |
| Admin | The configured address is checked on the server. TOTP verification is session-bound for 30 minutes. The current 30-second counter cannot be reused. A test vector, replay, expiry and directory restrictions passed. Admin MFA recovery is manual. Access events record the actor, operation, workspace and time. They do not contain student work. |
| Isolation and database | Parameterised SQL and separately bound databases are used instead of row-level policies. Staff cannot choose another tenant. Tests use identical record IDs across two databases, wrong binding markers, direct APIs, detail requests, CSV exports, expired parent links and a suspended workspace. Full contact, timetable and academic visibility within each permitted staff role still needs customer review. |
| Entitlements | Snapshot queries, mutations, details, CSV, parent reports, callbacks, scheduled phases, outbox delivery and Google reporting apply service checks. Tests cover representative routes. Every possible combination and in-flight operation has not been verified. Existing exports cannot be recalled. |
| Inputs and XSS | JSON content-type checks, bounded streaming request bodies, existing domain validation, escaped OAuth errors, React text rendering, payment link checks, provider URL constraints and CSV protections. A literal text round trip was tested. No general customer file upload route was found. Complete browser-based testing of every form was outside the verified scope. |
| Rate limiting | D1 counters include login starts at 20 per 10 minutes per IP, MFA at 6 per 5 minutes, invitations at 12 per 10 minutes, and separate limits for callbacks, staff, management, parent start/exchange, scheduler, AI processing and billing. Burst sign-in test passed. Shared-network and distributed traffic behavior remain untested. |
| Origins and headers | Same-origin staff and parent writes require Origin. The configured HTTPS host is checked. No credentialed cross-origin access is enabled. The Worker sets CSP with script nonces, frame denial, HSTS, nosniff, no-referrer, a permissions policy and no-store for application responses. The local Worker test checked a subset. Inline styles are allowed. Nonces are attached across the framework HTML shell, so keep untrusted markup out of it. Verify actual edge headers and OAuth redirects. |
| API keys and configuration | Google secrets, TOTP seed and per-institute vault keys are Worker secrets. Existing connection settings use AES-GCM. No credential values are required in source. A local signature scan of 222 original non-runtime files and the rebuilt public client found no matching common credential formats. It is heuristic. Runtime binaries and Git history were not scanned. Client checks also found no private binding names tested or public .map files. |
| Exposed files and debugging | Only dist/client is the asset directory. The old installer, record dump, runtime, old backups and source-only examples are excluded. Ignore rules cover local secrets and state. Request failures log a generic message. Production observability is off by default. Framework, provider and infrastructure logs still need redaction review. Deploy status-only monitoring and restrict access before customer use. |
| Dependencies | Initial pnpm audit counts were 5 critical, 38 high, 44 moderate and 11 low. Final audit returned zero reported advisories across 869 dependency entries. Updated Next, React, React Server DOM, Vinext, Vite, Cloudflare integration, Wrangler, Drizzle, types and lockfile. Removed the unused direct Zod declaration. Transitive overrides include Zod, minimatch and esbuild and require regression checks. Deprecated transitive packages reported by installation include @esbuild-kit/core-utils, @esbuild-kit/esm-loader and node-domexception. See evidence/ for advisory metadata and the initial outdated list. |
| Recovery | A synthetic SQLite backup restored successfully and passed integrity and record checks. No remote recovery, secret restoration, retention or end-to-end rollback was tested. |

## Privacy boundary

The platform dashboard gets the owner's email, workspace ID, access and invitation status, expiry, service grants and edit revision. Content endpoints refuse the platform role. A separate bearer link still grants its holder access outside an administrator session. A person with infrastructure control could read D1, change the Worker, copy backups or grant new access. The shared Worker can reach every configured binding. This is application-level separation, without an end-to-end confidentiality guarantee. Stronger separation would require independent execution identities and controls over key release, potentially customer-held keys and client-side encryption. That would affect server-side reporting, reminders and AI processing.

## Reproducible evidence

Original baseline ran 54 checks. Updated tests ran 69 checks with 0 failures, including 15 new access, recovery and rendering tests. The compiled Worker passed three additional groups using local Miniflare and synthetic sessions. The local browser showed the signed-out page and Google recovery link. Authenticated browser screens were not tested. The signed-out preview rejected its local HTTP origin as intended.

A fresh separate copy was installed from the frozen lockfile using a local pnpm cache. Type checking, tests, production build, Worker checks and a dry run all completed. The dry run reported roughly 402 KiB compressed. Wrangler applied one control migration and four tenant migrations locally. No remote commands were run against Cloudflare.

```text
unzip -Z1 Fluxwell_Cloudflare_Setup.zip
pnpm install --frozen-lockfile --ignore-scripts
node tests/run.mjs
pnpm outdated --format json
pnpm audit --json
pnpm install --ignore-scripts
pnpm exec drizzle-kit generate --name workspace
pnpm exec wrangler d1 migrations apply DB --local --config wrangler.json
pnpm exec wrangler d1 migrations apply TENANT_ALPHA --local --config wrangler.json
pnpm install --frozen-lockfile --offline --ignore-scripts
pnpm peers check
pnpm check
pnpm test
pnpm build
node tests/worker.mjs
pnpm exec wrangler deploy --dry-run --config dist/server/wrangler.json
```

These are the principal commands used during development. For a new install follow README.md and use the included migrations without regenerating them. Additional tools included Python zipfile and regular-expression checks, SQLite, local browser inspection and Prettier. See evidence/tests.txt, evidence/worker.txt and evidence/dependencies-after.json for outputs.

## Implementation map

- **app/access.tsx, app/page.tsx, app/globals.css** provide the common login, authenticator challenge and customer access dashboard.
- **lib/access.ts, lib/staff-auth.ts, lib/api.ts, app/api/{session,platform,health}/route.ts** handle identity, current authorisation, service policy, invitations, account administration and readiness.
- **control/0001_identity.sql, db/schema.ts, drizzle/0003_workspace.sql and drizzle/meta** add the control schema, institute marker and guardian expiry. The first three institute migrations are retained.
- **lib/core.ts, lib/domain.ts, lib/messaging.ts, lib/automation.ts, lib/client.ts** cover scoped records, validation, assistant context, jobs, reporting and portal routing.
- **app/workspace.tsx, app/portal/page.tsx, app/parent-updates.tsx** adapt the existing interfaces to assigned services and institute links.
- **worker.ts, public/_headers, wrangler.json, .env.example, .gitignore, .npmrc, package.json, pnpm-workspace.yaml and pnpm-lock.yaml** define runtime protections, deployment and dependencies.
- **integrations/GoogleBridge.gs and the Make blueprint** include institute routing. **tests/** contains the updated harness and isolated access and Worker checks.

## Review references

The review used [OWASP ASVS](https://asvs.owasp.org/), [OWASP Broken Access Control](https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/), the [OWASP multi-tenant guidance](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html), [Google identity guidance](https://developers.google.com/identity/openid-connect/openid-connect), and Cloudflare's [D1 migration](https://developers.cloudflare.com/d1/reference/migrations/) and [limits](https://developers.cloudflare.com/d1/platform/limits/) documentation as reference points. No compliance certification or independent penetration test is claimed.
