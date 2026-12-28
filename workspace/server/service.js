'use strict';
/**
 * p19432 initial workspace: shared ticket board service (DEFECTIVE, do not fix here).
 * Public API: createService(dbPath) -> {claim, complete, get, claims, tasks}
 */
const fs = require('node:fs');

function createService(dbPath) {
  function read() { return JSON.parse(fs.readFileSync(dbPath, 'utf8')); }
  function write(s) { fs.writeFileSync(dbPath, JSON.stringify(s)); }

  function claim(taskId, agentId, requestId) {
    const s = read();
    const t = s.tasks.find(x => x.id === Number(taskId));
    if (!t) return { ok: false };
    // DEFECT 1: status machine not checked
    t.status = 'assigned';
    t.assigned_to = agentId;
    // DEFECT 2: no idempotency key
    s.claims.push({ task_id: t.id, agent_id: agentId, request_id: requestId });
    // DEFECT 3: non-atomic read-modify-write, no cross-process lock
    write(s);
    return { ok: true, status: 'assigned' };
  }

  function complete(taskId, agentId) {
    const s = read();
    const t = s.tasks.find(x => x.id === Number(taskId));
    // DEFECT 4: transition and ownership not checked
    if (!t) return { ok: false };
    t.status = 'completed';
    write(s);
    return { ok: true, status: 'completed' };
  }

  function get(taskId) { return read().tasks.find(x => x.id === Number(taskId)) || null; }
  function claims() { return read().claims.slice(); }
  function tasks() { return read().tasks.map(t => Object.assign({}, t)); }
  return { claim, complete, get, claims, tasks };
}

module.exports = { createService };
