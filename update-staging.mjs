// Intended only for the already deployed Fluxwell Windows staging environment.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, basename } from 'node:path';

const source = 'wrangler.json',
  built = 'dist/server/wrangler.json';
export function verifyConfig(c) {
  if (
    c.name !== 'fluxwell-staging' ||
    c.vars?.PUBLIC_APP_URL !== 'https://fluxwell-staging.fluxwell0.workers.dev' ||
    c.vars?.PLATFORM_ADMIN_EMAIL !== 'fluxwell0@gmail.com' ||
    c.d1_databases?.length !== 2 ||
    !c.d1_databases.some(
      (x) =>
        x.binding === 'DB' &&
        x.database_id === '43d6d74c-1857-488d-9a61-355868e0336a' &&
        basename(x.migrations_dir) === 'control',
    ) ||
    !c.d1_databases.some(
      (x) =>
        x.binding === 'TENANT_ALPHA' &&
        basename(x.migrations_dir) === 'drizzle' &&
        x.database_id === 'dcb844aa-88f1-461c-9810-a26bdeca854c',
    ) ||
    !c.durable_objects?.bindings?.some((x) => x.name === 'INSTITUTES' && x.class_name === 'Institute') ||
    !c.migrations?.some((m) => m.new_sqlite_classes?.includes('Institute')) ||
    c.routes?.length ||
    c.route
  )
    throw Error('Expected the existing Fluxwell staging configuration. No changes applied.');
}
export function upgrade(command, backup) {
  const names = () =>
    JSON.parse(command(['secret', 'list', '--format', 'json', '--config', source], true)).map((s) => s.name);
  const required = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'VAULT_ALPHA', 'ADMIN_TOTP_SECRET'];
  const secrets = names();
  if (required.some((name) => !secrets.includes(name)))
    throw Error('Existing staging secrets are missing. Check the Cloudflare login and Worker name.');
  console.log('Applying the control database migration. Applying additive alpha migrations next.');
  command(['d1', 'migrations', 'apply', 'DB', '--remote', '--config', source, '--force']);
  command(['d1', 'migrations', 'apply', 'TENANT_ALPHA', '--remote', '--config', source, '--force']);
  if (!secrets.includes('WORKSPACE_MASTER')) {
    const data = JSON.parse(
      command(
        [
          'd1',
          'execute',
          'DB',
          '--remote',
          '--config',
          source,
          '--json',
          '--command',
          'SELECT count(*) AS n FROM subscriptions WHERE store_key IS NOT NULL',
        ],
        true,
      ),
    );
    if (data[0]?.results?.[0]?.n !== 0)
      throw Error(
        'Cannot create a replacement workspace key. Restore the original WORKSPACE_MASTER before continuing.',
      );
    console.log('Setting up the new private workspace key.');
    const secret = backup();
    if (!/^[A-Za-z0-9+/]{43}=$/.test(secret)) throw Error('Unable to prepare the workspace key.');
    command(['secret', 'put', 'WORKSPACE_MASTER', '--config', source], false, secret);
    if (!names().includes('WORKSPACE_MASTER')) throw Error('Workspace key could not be confirmed.');
  }
  command(['deploy', '--config', built]);
}
function command(args, capture = false, input) {
  const r = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args], {
    encoding: 'utf8',
    input,
    stdio: [input ? 'pipe' : 'inherit', capture ? 'pipe' : 'inherit', 'inherit'],
  });
  if (r.error || r.status !== 0)
    throw Error('Wrangler could not complete ' + args.slice(0, 2).join(' ') + '.');
  return r.stdout;
}
function protectedKey() {
  // Windows DPAPI protects the local recovery copy for this Windows profile.
  const ps = `
 $ErrorActionPreference='Stop'
 $folder=Join-Path $env:LOCALAPPDATA 'Fluxwell'
 [void][System.IO.Directory]::CreateDirectory($folder)
 $path=Join-Path $folder 'fluxwell-staging-master.dpapi'
 if (!(Test-Path -LiteralPath $path)) {
   $key=ConvertTo-SecureString -String ([Console]::In.ReadToEnd().Trim()) -AsPlainText -Force
   $encrypted=ConvertFrom-SecureString -SecureString $key
   $stream=[IO.File]::Open($path,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
   try { $bytes=[Text.Encoding]::ASCII.GetBytes($encrypted); $stream.Write($bytes,0,$bytes.Length) } finally { $stream.Dispose() }
 }
 $value=ConvertTo-SecureString -String ([IO.File]::ReadAllText($path))
 [Console]::Out.Write([System.Net.NetworkCredential]::new('fluxwell',$value).Password)
 `;
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
    encoding: 'utf8',
    input: randomBytes(32).toString('base64'),
  });
  if (r.error || r.status !== 0)
    throw Error('Windows could not protect the recovery key in LocalAppData. No key was uploaded.');
  return r.stdout.trim();
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.platform !== 'win32') throw Error('Run UPDATE-STAGING.cmd using Windows.');
    for (const path of [source, built]) verifyConfig(JSON.parse(readFileSync(path, 'utf8')));
    upgrade(command, protectedKey);
  } catch (e) {
    console.error(
      e instanceof SyntaxError
        ? 'Unexpected response from Wrangler. Verify your Cloudflare login.'
        : e.message,
    );
    process.exitCode = 1;
  }
}
