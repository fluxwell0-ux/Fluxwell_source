# Fluxwell staging security notes

## Access and data

Google sign-in and the separate administrator authenticator gate remain in place. The control database holds verified identity, invitations, service and plan settings, and access history. The Worker resolves the workspace on the server. Browser-supplied workspace identifiers do not confer access. Owner activation binds the verified Google subject. Service and subscription checks run on protected requests. Existing in-flight operations and previously exported data cannot be recalled.

The existing alpha institute continues to use its bound D1 database and VAULT_ALPHA. Automatic workspaces use separate named SQLite Durable Objects under INSTITUTES. An independent random store identifier in the control database participates in object addressing and key derivation. On first storage use the class applies the tenant SQL migrations and initialises the workspace marker and institute name. Future tenant schema changes must extend the migration list in lib/institute.ts and upgrade legacy D1 separately. Keep both store_key and the object namespace intact.

The Worker derives separate vault keys from WORKSPACE_MASTER using HMAC-SHA-256 with the workspace and store identifier. Connection credentials use AES-GCM. Institute records are not end-to-end encrypted. Infrastructure administrators with code, database, backup or secret access remain privileged. Restrict Cloudflare roles and protect administrator recovery methods. A compromise of the shared Worker or master key can affect multiple tenants.

The installer checks existing secret names. It creates WORKSPACE_MASTER only if missing and no automatic stores are registered. Its protected local copy is in %LOCALAPPDATA%\Fluxwell\fluxwell-staging-master.dpapi for the Windows profile that generated it. Do not delete, publish or share this file. It relies on that Windows profile and is not a portable backup. An existing cloud secret is left alone. Before production arrange independent protected recovery of vault keys, the control database, individual institute stores and Google data. Rehearse recovery with disposable records. A D1 export alone does not contain automatic workspaces.

## Provider and operational limits

The web app receives a shared secret for each bridge request. Use a separate private script and workbook per institute, grant only trusted administrators editing rights, and review access to spreadsheet, calendar and email capabilities. The Worker checks the deployment's workspace and origin before transferring institute records. A malicious provider or trusted editor could still disclose data. Workbooks, calendars, outgoing messages and exported files need their own retention and access policies. No real provider calls were used for local verification.

The system supports subscription tracking and access control. Automatic customer charging, invoicing for Fluxwell subscriptions, cancellation refunds and taxation are outside this release. Student fee functions are separate.

Keep the original setup ZIP, database exports, secrets, authentication backups, local configuration and build output private. Use the generated Worker deployment only. No records, provider secrets or production-state backups are included in this release. Test-only fixtures in tests are synthetic. This staging build has not been certified for real student data or multi-customer production traffic.

## Learning pilot

Read [the pilot security review](docs/FLUXWELL_2_SECURITY_REVIEW.md) before enabling intelligence. DEMO.cmd runs a synthetic logged-in owner on loopback. Never publish, proxy, tunnel or enter real information into the demonstration server.
