# Fluxwell Institute | Cloudflare staging guide

**14 December 2026 · Engineering build for isolated evaluation.** Keep the current experiment running separately. No remote migration, DNS change, customer invitation or live provider activity was performed. Read SECURITY.md before using customer records.

## 1. Keep the original package private

The supplied Windows setup ZIP includes migration/records.sql, server bundles and authentication backups. Do not serve it or this project directory as public web assets. If the original ZIP itself was shared publicly, restrict the download immediately, establish who could download it, review the snapshot privately, invalidate exposed access links and credentials and assess any obligations to affected people. Publishing the Worker alone does not establish that the ZIP was shared.

This package contains source, migrations, tests and evidence. The old installer, its compiled output, old links, database contents and machine-specific state were left out. Do not run the original SETUP.cmd against this build.

## 2. Verify locally

Use Node.js 24 LTS and pnpm 11.25.0. In PowerShell, open the extracted Fluxwell directory. If you do not have pnpm, install the pinned version with `npm install --global pnpm@11.25.0`.

```powershell
pnpm install --frozen-lockfile --ignore-scripts
pnpm peers check
pnpm check
pnpm test
pnpm audit
pnpm build
node tests/worker.mjs
pnpm exec wrangler deploy --dry-run --config dist/server/wrangler.json
```

The test suite uses disposable databases and provider fixtures. The Worker tests use Wrangler's local Miniflare dependency. They do not use real Google accounts. Run `pnpm dev` to inspect the interface at the printed address. On a local HTTP address the origin check rejects sign-in. The message about the configured Fluxwell address is expected. Use an isolated HTTPS Worker for real sign-in. There is no development password or fallback owner.

Optional local D1 checks use separate database bindings.

```powershell
pnpm exec wrangler d1 migrations apply DB --local --config wrangler.json
pnpm exec wrangler d1 migrations apply TENANT_ALPHA --local --config wrangler.json
```

## 3. Provision an isolated staging environment

Use synthetic data only. Keep a separate Worker, Google OAuth client, control database, institute databases, provider accounts and keys for each environment. Check the Cloudflare account and names before proceeding. Stop if an intended new name is already in use.

```powershell
pnpm exec wrangler login
pnpm exec wrangler whoami
pnpm exec wrangler d1 create fluxwell-control-staging
pnpm exec wrangler d1 create fluxwell-alpha-staging
```

In wrangler.json replace the two placeholder database IDs with the corresponding IDs. Keep DB assigned to the control database and TENANT_ALPHA to the empty institute database. Keep their respective migration directories control and drizzle. Never reuse the existing institute DB as DB. Use a unique Worker name and set PUBLIC_APP_URL to its exact HTTPS origin, for example `https://fluxwell-staging.YOUR-SUBDOMAIN.workers.dev` with your actual subdomain, no path or trailing slash. Verify the workers.dev subdomain in Cloudflare. Leave PLATFORM_ADMIN_EMAIL set to fluxwell0@gmail.com. A domain purchase is unnecessary.

Apply the following only to the new databases after confirming names and IDs.

```powershell
pnpm exec wrangler d1 migrations apply DB --remote --config wrangler.json
pnpm exec wrangler d1 migrations apply TENANT_ALPHA --remote --config wrangler.json
pnpm exec wrangler d1 execute TENANT_ALPHA --remote --config wrangler.json --command "INSERT INTO workspace_identity(singleton,slug) VALUES(1,'alpha')"
pnpm build
node tests/worker.mjs
pnpm exec wrangler deploy --dry-run --config dist/server/wrangler.json
```

The identity insert is intentionally one-time. A conflict means stop and verify ownership. Never overwrite the marker. Confirm both bindings, environment and origin in the dry run. If they are correct, publish only this new staging Worker.

```powershell
pnpm exec wrangler deploy --config dist/server/wrangler.json
```

The new Worker cannot authorise a Google login until the secrets below are configured. Deploy the generated Worker with its client assets. Never upload the source ZIP, dist/server or original application directory as a static site.

## 4. Configure identity and secrets

Create a Google OAuth web application with the exact authorised redirect URI `PUBLIC_APP_URL/auth/callback`, replacing PUBLIC_APP_URL with the actual origin. During Google testing, add the platform administrator and dedicated test users to the Google test audience. The Google test list does not grant application membership. The app requests openid and email. Keep Google account recovery methods and two-step verification current.

In the new Worker's Settings → Variables and Secrets, use **Secret** for each value below. Save and deploy the configuration. Never paste the values into chat, source files, screenshots or shell arguments.

| Key | Value |
|---|---|
| GOOGLE_CLIENT_ID | The staging Google web client ID |
| GOOGLE_CLIENT_SECRET | The corresponding Google secret |
| ADMIN_TOTP_SECRET | A unique 20-byte random secret encoded as exactly 32 uppercase Base32 characters with no padding. Enrol the same secret in the administrator's authenticator with SHA-1, six digits and a 30-second period. Keep a protected recovery copy. |
| VAULT_ALPHA | A unique 32-byte random key encoded as standard Base64. Back it up securely. Losing it can make saved connection credentials unreadable. |

Generate secrets privately in a trusted password manager or on an offline trusted device. For example, a local Python interpreter can generate the authenticator seed with `import secrets, base64; print(base64.b32encode(secrets.token_bytes(20)).decode())` and the vault key with `print(base64.b64encode(secrets.token_bytes(32)).decode())`. Use a private, unrecorded terminal and transfer directly to protected storage. Never reuse a seed or vault key between environments. The configuration example contains no key material. For lost MFA, verify the operator independently, terminate the admin sessions in the control DB, rotate the seed and re-enrol. No public recovery bypass exists.

## 5. Authorise the first institute

1. Check that /api/health returns ok and that /api/session returns 401 while signed out. Health checks the control schema only.
2. Open the root address. Use **Continue with Google** as the configured platform admin. Enter the current authenticator code. A successful code unlocks administrative operations for 30 minutes within the 12-hour Google-backed application session.
3. Enter workspace ID **alpha**, the institute owner's authorised Google email and the agreed optional services. Choose **Authorise account**. Share the central login address privately with the intended recipient. The app does not send mail. A verified login consumes the pending authorisation within seven days and binds the Google subject. Use **Renew invite** for an unclaimed grant. An expired or compromised invitation should be revoked if it is no longer intended.
4. Sign in as the customer in a separate browser profile. Institute admins manage additional staff under Institute settings. Activating existing staff requires new grants in the control DB. Roles are admin, counsellor, teacher and accountant. Each email and Google subject is bound to one institute in this release.
5. **Edit services** changes the optional feature list. **Suspend** stops workspace access and clears its staff sessions. **Reactivate** allows fresh login. **Revoke** is permanent in the UI. Records and the reserved workspace identifier are retained. Check outstanding payments and queued messages before changing access. Reconcile payments received externally while callbacks were disabled.
6. For beta, provision a separate DB and add TENANT_BETA, VAULT_BETA and the permanent beta identity marker. Apply the same institute migrations to that DB and rebuild/redeploy. Workspace IDs are 2–30 lowercase letters or digits starting with a letter. Verify account capacity before growing the binding list.

## 6. Reconnect integrations separately

Each institute needs its own provider credentials and destination accounts. Keep external delivery off until acceptance. For alpha, the public portal is `/portal?w=alpha`. Issue new private parent links under Students or Admissions. Links expire after 30 days and are sensitive bearer credentials. Pre-migration links have no expiry metadata and are rejected. Previous copies in messages or sheets cannot be recalled.

Use `/api/automation?w=alpha`, `/api/webhooks/whatsapp?w=alpha` and `/api/webhooks/razorpay?w=alpha` on the same HTTPS origin. Use the relevant workspace ID for every connection. The scheduler requires its unique bearer key. Provider signatures still apply. Never put credentials in a URL.

For Google reporting, create an isolated private workbook with Summary and the tab names in integrations/registers.json. Copy integrations/GoogleBridge.gs and appsscript.json into its bound Apps Script project, enable the required Google Sheets and Calendar services, reload and use Fluxwell → Configure connection. Enter the origin, workspace ID and the new key from Automation. Save the returned bridge secret privately. Deploy the script as the account authorised by the institute with access for the Worker and confirm the shared-secret check. Enter its /exec URL and bridge secret in Automation. Test the health check, reporting and calendar using synthetic records before enabling the scheduler. Protect all workbook editors as privileged users. Disabled tabs are skipped and old copies may remain.

For optional Make, import the included blueprint into a new scenario. Replace the URL, workspace and bearer placeholders. Avoid duplicate schedulers. Keep the unrelated marketing scenario separate. Confirm provider-specific quotas and recipient consent before live delivery.

## 7. Migration, recovery and future domain

Before any real cutover, freeze writes and schedulers, export both control and institute DBs to separate encrypted storage, record the Worker version, retain key versions and test restoration into isolated databases. Use `pnpm exec wrangler d1 export TENANT_ALPHA --remote --config wrangler.json --output=PATH_TO_PROTECTED_FILE` with an actual protected path outside the repository. Repeat for DB and every institute binding. Review the export for session data and keep access restricted.

For the existing experiment, work only on a verified clone. Confirm its schema, migration ledger, data ownership and vault key. Apply 0003 only after 0000–0002 are confirmed. The old tenant staff and session tables are ignored by the new login. Establish customer ownership privately before loading any customer records. Never expose an unassigned populated database to the invitation flow. Compare record counts and balances, reissue links, check workbook destinations, rehearse rollback and obtain acceptance. The supplied snapshot is deliberately excluded. A live migration needs a separate rehearsal and is outstanding.

For rollback stop new writes, preserve new transactions and provider acknowledgements, restore the prior Worker with matching database copies and key versions, invalidate old sessions, reconcile external work and verify both tenants before resuming. Do not roll the old single-institute Worker onto the new control DB. No destructive down migration is included.

For a final domain, attach the custom hostname to the approved Worker in Cloudflare, verify DNS and HTTPS, register the new exact Google callback, update PUBLIC_APP_URL, rebuild and deploy, update every callback and reporting destination, and reissue links. Test fresh sessions and retire old routes and OAuth redirects after migration. Keep alerts for login failures, delivery backlog, unexpected costs and database health. Agree retention, deletion and recovery expectations with the institute before onboarding real users.
