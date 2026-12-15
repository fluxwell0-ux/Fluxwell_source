@echo off
setlocal
cd /d "%~dp0"
set "WRANGLER_SEND_METRICS=false"
echo Synthetic records only. No deployment or Cloudflare sign-in.
call pnpm install --frozen-lockfile --ignore-scripts
if errorlevel 1 goto failed
call pnpm build
if errorlevel 1 goto failed
node tests/demo.mjs
if errorlevel 1 goto failed
exit /b 0
:failed
echo The demo could not start. See the error above.
pause
exit /b 1
