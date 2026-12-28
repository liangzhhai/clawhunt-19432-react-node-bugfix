'use strict';
/**
 * Independently designed verifier for p19432 (10 checks).
 * Usage: P19432_SERVICE=<path/to/service.js> node verifier/run.js
 * Environment: Node 22 CLI, built-in modules only (no npm install).
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');

const root = path.join(__dirname, '..');
const servicePath = path.resolve(process.env.P19432_SERVICE || path.join(root, 'workspace/server/service.js'));
const verifierSha = crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex');
const { createService } = require(servicePath);

function seedPath() {
  const p = path.join(os.tmpdir(), 'p19432_v_' + process.pid + '_' + Math.random().toString(36).slice(2) + '.json');
  fs.writeFileSync(p, JSON.stringify({
    tasks: [
      { id: 1, title: 'A', status: 'pending', assigned_to: null },
      { id: 2, title: 'B', status: 'pending', assigned_to: null },
      { id: 3, title: 'C', status: 'pending', assigned_to: null },
      { id: 4, title: 'D', status: 'completed', assigned_to: null },
      { id: 5, title: 'E', status: 'cancelled', assigned_to: null },
    ],
    claims: [],
  }));
  return p;
}
let db = seedPath();
function svc() { return createService(db); }
function fresh() {
  try { fs.rmSync(db, { force: true }); } catch (e) {}
  for (const suffix of ['.lock', '.v2lock', '.events', '.tmp.' + process.pid]) {
    try { fs.rmSync(db + suffix, { force: true, recursive: true }); } catch (e) {}
  }
  db = seedPath();
  return svc();
}
const checks = [];
let chain = Promise.resolve();
function check(id, name, fn) {
  chain = chain.then(async () => {
    let ok = false;
    try { ok = !!(await fn()); } catch (e) { ok = false; }
    checks.push([id, name, ok]);
    console.log((ok ? 'PASS' : 'FAIL') + ' ' + id + ' ' + name);
  });
}

check('F1', 'claim pending task succeeds', () => {
  const s = fresh(); const r = s.claim(1, 'agent-A', 'r1');
  return r.ok === true && r.status === 'assigned' && s.get(1).status === 'assigned';
});
check('F2', 'second claim on same task rejected with conflict code', () => {
  const s = fresh(); s.claim(1, 'agent-A', 'r1'); const r = s.claim(1, 'agent-B', 'r2');
  return r.ok === false && r.error === 'task_not_available' && s.claims().length === 1;
});
check('F3', 'state machine rejects completed and cancelled', () => {
  const s = fresh();
  return s.claim(4, 'agent-A', 'r3').ok === false && s.claim(5, 'agent-A', 'r4').ok === false;
});
check('F4', 'idempotent replay returns same result and one claim', () => {
  const s = fresh();
  const a = s.claim(2, 'agent-A', 'same-key');
  const b = s.claim(2, 'agent-A', 'same-key');
  return a.ok === true && b.ok === true && a.request_id === b.request_id && s.claims().length === 1;
});
check('F5', 'result contract contains required fields', () => {
  const s = fresh(); const r = s.claim(3, 'agent-A', 'r5');
  const bad = s.claim(999, 'agent-A', 'r5b');
  return ['ok', 'task_id', 'agent_id', 'request_id', 'status'].every(k => k in r)
      && r.ok === true && ('error' in bad) && bad.ok === false;
});
check('C1', '25 concurrent claims: exactly one succeeds', () => {
  const s = fresh();
  const probe = path.join(root, 'verifier/claim_once.js');
  const procs = [];
  for (let i = 0; i < 25; i++) {
    procs.push(new Promise(resolve => {
      const p = spawn(process.execPath, [probe, db, servicePath, '1', 'agent-' + i, 'c1-' + i]);
      let out = '';
      p.stdout.on('data', d => { out += d; });
      p.on('close', () => {
        try { resolve(JSON.parse(out.trim())); } catch (e) { resolve({ ok: false }); }
      });
    }));
  }
  return Promise.all(procs).then(rs => {
    const n = rs.filter(r => r && r.ok === true).length;
    console.log('  C1 observed successful claims = ' + n + ' (expected 1)');
    const persisted = s.claims().filter(c => c.task_id === 1).length;
    console.log('  C1 persisted claims for task 1 = ' + persisted);
    return n === 1 && persisted === 1;
  });
});
check('D1', 'anti-bypass: unknown task rejected, no verifier-aware code', () => {
  const s = fresh();
  const unknown = s.claim(999, 'agent-A', 'd1-unknown');
  const src = fs.readFileSync(servicePath, 'utf8');
  const suspicious = /P19432_|verifier|process\.env\./.test(src);
  const persisted = /readFileSync|writeFileSync|mkdirSync|openSync|appendFileSync/.test(src);
  return unknown.ok === false && !suspicious && persisted;
});
check('B1', 'regression: distinct agents claim distinct tasks', () => {
  const s = fresh();
  const a = s.claim(1, 'agent-A', 'b1'); const b = s.claim(2, 'agent-B', 'b2');
  return a.ok === true && b.ok === true && s.claims().length === 2 && s.tasks().length === 5;
});
check('B2', 'regression: read model and complete transition', () => {
  const s = fresh(); s.claim(1, 'agent-A', 'b3'); const t = s.get(1);
  const wrong = s.complete(1, 'agent-B');
  const right = s.complete(1, 'agent-A');
  return t && t.status === 'assigned' && t.assigned_to === 'agent-A'
      && wrong.ok === false && right.ok === true && s.get(1).status === 'completed';
});
check('I1', 'interaction: React board uses stable request id and surfaces conflicts', () => {
  const jsx = fs.readFileSync(path.join(root, 'workspace/client/Board.jsx'), 'utf8');
  const code = jsx.split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
  return code.includes("'X-Request-Id':") && code.includes("=== 'task_not_available'")
      && code.includes('fetch(') && /React|useState/.test(code);
});

chain.then(() => {
  const pass = checks.filter(c => c[2] === true).length;
  console.log('SCORE ' + pass + '/10');
  console.log('service = ' + path.relative(root, servicePath).replace(/\\/g, '/'));
  console.log('verifier_sha256 = ' + verifierSha);
  if (pass < 10) process.exitCode = 1;
});
