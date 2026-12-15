# Fluxwell 2.0 · Private pilot

Start with **DEMO.cmd** on your Windows computer. See [the synthetic walkthrough](docs/FLUXWELL_2_DEMO.md). This build extends the previous Cloudflare staging upgrade. The five new sections share teacher decisions and register records. A first login to an existing institute keeps learning analysis switched off. The local demonstration opts in only fictional data.

- [Engineering status and next tasks](docs/FLUXWELL_2_IMPLEMENTATION_STATUS.md)
- [Feature specifications](docs/FLUXWELL_2_FEATURE_SPECIFICATIONS.md) and [data model](docs/FLUXWELL_2_DATABASE_SCHEMA.md)
- [Pilot checklist](docs/FLUXWELL_2_PILOT_GUIDE.md), [security](docs/FLUXWELL_2_SECURITY_REVIEW.md) and [limitations](docs/FLUXWELL_2_KNOWN_LIMITATIONS.md)
- [Local evidence](docs/FLUXWELL_2_TEST_REPORT.md) and [remote staging instructions](docs/FLUXWELL_2_DEPLOYMENT_GUIDE.md)

## Existing Cloudflare setup

The package targets the existing fluxwell-staging Worker only. Keep it private. It identifies your staging resources. Never upload the source directory as public assets. UPDATE-STAGING.cmd applies pending control and alpha migrations and deploys. Existing automatic institutes migrate on first access. The earlier fluxwell-institute Worker and the original ChatGPT Site are separate.

## Platform administration

- Open the alpha row to name the account, assign a monthly price in whole rupees, pick services and set an optional end date. Existing accounts begin as Legacy with an unspecified price shown as zero and no expiry. Changing the directory label leaves the institute's own branding unchanged.
- **Add institute** creates a unique workspace and a seven-day verified Google invitation for a new owner email. Copy and share the invitation privately. No email is sent automatically. An email or Google identity can belong to one workspace. Use an account distinct from the platform administrator. If Google blocks a sign-in while the OAuth app is in testing, check its Audience settings and test-user eligibility.
- Core includes students, courses and timetable. Essentials adds admissions, attendance and fees. Complete enables every optional service. These presets are editable starting points. Service checkboxes determine actual access. The displayed monthly value totals active, accepted accounts. It does not represent received money or issue charges.
- Dates include the selected day through the end of that day in India. Expiry blocks requests to staff, parent and background services. Extend the date to renew a subscription. Renew invitation only extends a pending sign-in window. Suspension remains until reactivation. Revocation is permanent in the dashboard. Records survive service changes. A new Google sign-in may be needed after renewal.
- The platform dashboard shows access metadata only. It does not open customer content.

## Institute and Google setup

Use the institute admin account. The overview guides you through course, batch, class and student setup. Select a total to open its section. Ctrl+K or Command+K opens the section finder.

1. Enable Automation in the platform account, then return to the institute. Under **Automation → Sheets & Calendar** expand **Connect this institute**.
2. Use a new, private, blank Google Sheet for this workspace only. In Extensions → Apps Script replace Code.gs with the bridge, and show and replace appsscript.json in Project Settings. The app provides copy buttons. The originals are also in integrations. Save and reload the sheet.
3. Generate a background key in Fluxwell. If one already exists, use its saved copy or coordinate replacement with any existing scheduled jobs. In the spreadsheet's Fluxwell menu select Configure connection. Supply the exact staging origin, workspace ID and background key. Review Google's permissions before authorising. The script creates 12 register tabs, Summary, internal logs and a class calendar. Keep the displayed bridge secret private.
4. Deploy the bound script as a web app executing as the institute owner, accessible to Anyone only where permitted by the organisation. Keep the workbook private. Each bridge request requires the secret and correct workspace and origin. Use the /exec URL and the secret in Connect Google. For a previously connected workbook update the script and deployment first. Never pair one workbook with two institutes.
5. Select **Verify**, then **Sync now**. Enable scheduler from the spreadsheet menu if background work is wanted. Verify again to update the displayed scheduler status. New connections do not switch on external messages. The scheduler also processes eligible queued jobs, so review messaging settings first.

Reporting is one way. Fluxwell overwrites its managed register ranges. Disabling a service skips future exports of that register. Remove any unwanted earlier copies from Google separately. Each sync supports up to 5,000 rows per register, with at most 20 changed Calendar events handled per run. Larger snapshots can also hit provider payload or time limits. The scheduler checks pending work each minute and requests sync approximately every five minutes. Keep editor access restricted because script editors can access the script properties. If the Google account cannot authorise the deployment, leave it disconnected.

Built-in enquiry handling uses course and timetable data, with English, Hindi and Marathi patterns for today and tomorrow. Unclear requests go to staff. Gemini is disabled. No language-model credential is required.

## Release checks

The evidence folder includes the local tests, built Worker checks and Wrangler dry-run summary. To reproduce after dependency installation, run these commands in order.

```
pnpm check
pnpm test
pnpm build
node tests/worker.mjs
node tests/upgrade.mjs
pnpm exec wrangler deploy --dry-run --config dist/server/wrangler.json
```

The Windows launcher, real Cloudflare account, live Google sign-in, Apps Script consent, delivery and scheduling need verification in the intended environment. Use fictional records until privacy, recovery and provider checks are complete.

[Apps Script manifests](https://developers.google.com/apps-script/concepts/manifests) · [Web app deployments](https://developers.google.com/apps-script/guides/web) · [Google API terms](https://ai.google.dev/gemini-api/terms) · [Cloudflare SQLite storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)
