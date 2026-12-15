@echo off
setlocal
cd /d "%~dp0"
set "WRANGLER_SEND_METRICS=false"
echo Fluxwell - update fluxwell-staging only
echo The installer will build locally, check your existing Worker, apply the
echo control and alpha database updates, add the new workspace key if missing and deploy.
echo Keep this window open until the final confirmation.
echo.
call pnpm install --frozen-lockfile --ignore-scripts
if errorlevel 1 goto failed
call pnpm build
if errorlevel 1 goto failed
node update-staging.mjs
if errorlevel 1 goto failed
echo.
echo Update complete. Open https://fluxwell-staging.fluxwell0.workers.dev
pause
exit /b 0
:failed
echo.
echo Update stopped. Read the last error above. Do not share any credentials.
pause
exit /b 1
