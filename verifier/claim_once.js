'use strict';
/** C1 concurrency probe: one process = one claim attempt. Prints a single JSON line. */
const [dbPath, servicePath, taskId, agentId, requestId] = process.argv.slice(2);
try {
  const { createService } = require(servicePath);
  const r = createService(dbPath).claim(Number(taskId), agentId, requestId);
  console.log(JSON.stringify(r));
} catch (e) {
  console.log(JSON.stringify({ ok: false, error: String(e && e.message || e) }));
}
