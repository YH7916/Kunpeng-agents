@echo off
cd /d "%~dp0"
pnpm exec tsx apps/kunpeng-cli/src/index.ts %*
