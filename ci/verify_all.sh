#!/usr/bin/env bash
# Produces the raw, unedited logs in reports/.
set -u
cd "$(dirname "$0")/.."
mkdir -p reports
SVC=workspace/server/service.js
BOARD=workspace/client/Board.jsx
export P19432_SERVICE="$SVC"

{
  echo "=== ENVIRONMENT ==="
  echo "runner = ${RUNNER_OS:-local-shell}"
  echo "github_actions = ${GITHUB_ACTIONS:-false}"
  echo "date = $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  node -v
  node -p "process.versions"
} > reports/ci_environment.log 2>&1

run() { node verifier/run.js >> "$1" 2>&1; echo "exit=$?" >> "$1"; }

echo "=== REPRO BEFORE (initial defective workspace) ===" > reports/repro_before.log
run reports/repro_before.log

node reference/apply.js > reports/apply.log 2>&1
echo "=== VERIFY AFTER (reference applied) ===" > reports/verify_after.log
run reports/verify_after.log

echo "=== SERVER SMOKE (reference applied) ===" > reports/server_smoke.log
node ci/smoke.js >> reports/server_smoke.log 2>&1
echo "exit=$?" >> reports/server_smoke.log

echo "=== VARIANTS / SECOND IMPLEMENTATION ===" > reports/mutant_check.log
for v in M1 M2 M3 V2; do
  cp "reference/variants/$v.js" "$SVC"
  echo "--- $v ---" >> reports/mutant_check.log
  run reports/mutant_check.log
done
cp reference/service.js "$SVC"
cp reference/Board.jsx "$BOARD"
echo "--- RESTORED REFERENCE ---" >> reports/mutant_check.log
run reports/mutant_check.log

echo "done"
