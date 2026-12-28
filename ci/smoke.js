'use strict';
/** AC2 evidence: start the real HTTP server and round-trip the claim API. */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const db = path.join(os.tmpdir(), 'p19432_smoke_' + process.pid + '.json');
fs.rmSync(db, { force: true });
const port = 3211;
const srv = spawn(process.execPath, ['workspace/server/serve.js'], {
  cwd: root,
  env: Object.assign({}, process.env, { PORT: String(port), P19432_DB: db }),
  stdio: ['ignore', 'pipe', 'pipe'],
});
let out = '';
srv.stdout.on('data', d => { out += d; });
srv.stderr.on('data', d => { out += d; });
const base = 'http://127.0.0.1:' + port;

(async () => {
  let ready = false;
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(base + '/api/tasks'); if (r.ok) { ready = true; break; } } catch (e) {}
    await new Promise(r => setTimeout(r, 100));
  }
  if (!ready) { console.log('SMOKE FAIL: server did not start'); srv.kill(); process.exitCode = 1; return; }
  const list = await (await fetch(base + '/api/tasks')).json();
  const claim = await (await fetch(base + '/api/tasks/1/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Request-Id': 'smoke-1' },
    body: JSON.stringify({ agent_id: 'smoke' }),
  })).json();
  const state = await (await fetch(base + '/api/tasks')).json();
  const one = state.tasks.find(t => t.id === 1);
  console.log('server stdout: ' + out.trim());
  console.log('GET /api/tasks count = ' + list.tasks.length);
  console.log('POST /api/tasks/1/claim = ' + JSON.stringify(claim));
  console.log('task 1 after claim = ' + JSON.stringify(one));
  srv.kill();
  const ok = list.tasks.length === 5 && claim.ok === true && one.status === 'assigned';
  console.log('SMOKE ' + (ok ? 'PASS' : 'FAIL'));
  if (!ok) process.exitCode = 1;
})();
