'use strict';
/**
 * p19432 V2: SECOND CORRECT IMPLEMENTATION (different strategy from reference).
 * Event-sourced append-only log + exclusive file lock; state is rebuilt from events.
 * Public API: createService(dbPath) -> {claim, complete, get, claims, tasks}
 */
const fs = require('node:fs');

function sleep(ms) {
  const a = new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(a, 0, 0, ms);
}

function withLock(dbPath, fn) {
  const lock = dbPath + '.v2lock';
  for (let i = 0; i < 500; i++) {
    let fd;
    try { fd = fs.openSync(lock, 'wx'); } catch (e) { sleep(2); continue; }
    try { fs.closeSync(fd); return fn(); }
    finally { try { fs.unlinkSync(lock); } catch (e) {} }
  }
  throw new Error('lock timeout');
}

function eventsPath(dbPath) { return dbPath + '.events'; }

function log(dbPath) {
  const p = eventsPath(dbPath);
  if (!fs.existsSync(p)) {
    const seed = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    fs.writeFileSync(p, JSON.stringify({ type: 'init', tasks: seed.tasks }) + '\n');
  }
  return fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
}

function append(dbPath, event) {
  fs.appendFileSync(eventsPath(dbPath), JSON.stringify(event) + '\n');
}

function rebuild(dbPath) {
  const state = { tasks: [], claims: [] };
  for (const e of log(dbPath)) {
    if (e.type === 'init') { state.tasks = e.tasks.map(t => Object.assign({}, t)); continue; }
    if (e.type === 'claim') {
      const t = state.tasks.find(x => x.id === e.task_id);
      t.status = 'assigned';
      t.assigned_to = e.agent_id;
      state.claims.push({ task_id: e.task_id, agent_id: e.agent_id, request_id: e.request_id });
    }
    if (e.type === 'complete') {
      const t = state.tasks.find(x => x.id === e.task_id);
      t.status = 'completed';
    }
  }
  return state;
}

function result(ok, taskId, agentId, requestId, status, error, extra) {
  const r = { ok: ok, task_id: Number(taskId), agent_id: agentId,
              request_id: requestId, status: status };
  if (error) r.error = error;
  if (extra) Object.assign(r, extra);
  return r;
}

function createService(dbPath) {
  // Ensure the event log exists (idempotent across processes).
  withLock(dbPath, () => { log(dbPath); });

  function claim(taskId, agentId, requestId) {
    return withLock(dbPath, () => {
      const state = rebuild(dbPath);
      const id = Number(taskId);
      const task = state.tasks.find(t => t.id === id);
      if (!task) return result(false, id, agentId, requestId, 'rejected', 'unknown_task');
      const previous = state.claims.find(c => c.request_id === requestId);
      if (previous) {
        return result(true, previous.task_id, previous.agent_id, previous.request_id,
                      'assigned', null, { replayed: true });
      }
      if (task.status !== 'pending') {
        return result(false, id, agentId, requestId, 'rejected', 'task_not_available');
      }
      append(dbPath, { type: 'claim', task_id: id, agent_id: agentId, request_id: requestId });
      return result(true, id, agentId, requestId, 'assigned');
    });
  }

  function complete(taskId, agentId) {
    return withLock(dbPath, () => {
      const state = rebuild(dbPath);
      const id = Number(taskId);
      const task = state.tasks.find(t => t.id === id);
      if (!task) return result(false, id, agentId, null, 'rejected', 'unknown_task');
      if (task.status !== 'assigned' || task.assigned_to !== agentId) {
        return result(false, id, agentId, null, 'rejected', 'invalid_transition');
      }
      append(dbPath, { type: 'complete', task_id: id, agent_id: agentId });
      return result(true, id, agentId, null, 'completed');
    });
  }

  function get(taskId) {
    const t = rebuild(dbPath).tasks.find(x => x.id === Number(taskId));
    return t ? Object.assign({}, t) : null;
  }
  function claims() { return rebuild(dbPath).claims.map(c => Object.assign({}, c)); }
  function tasks() { return rebuild(dbPath).tasks.map(t => Object.assign({}, t)); }
  return { claim, complete, get, claims, tasks };
}

module.exports = { createService };
