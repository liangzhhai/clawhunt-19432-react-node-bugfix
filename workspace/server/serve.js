'use strict';
/**
 * Zero-dependency HTTP server for local reproduction.
 *   node workspace/server/serve.js
 *   curl -X POST http://127.0.0.1:3200/api/tasks/1/claim -H 'Content-Type: application/json' \
 *        -H 'X-Request-Id: r1' -d '{"agent_id":"agent-A"}'
 */
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createService } = require('./service');
const { SEED } = require('./seed');

const dbPath = process.env.P19432_DB || path.join(os.tmpdir(), 'p19432_board.json');
if (!fs.existsSync(dbPath)) fs.writeFileSync(dbPath, JSON.stringify(SEED));
const svc = createService(dbPath);

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', c => { body += c; });
  req.on('end', () => {
    let payload = {};
    try { payload = body ? JSON.parse(body) : {}; } catch (e) { payload = {}; }
    const m = /^\/api\/tasks\/(\d+)\/(claim|complete)$/.exec(req.url || '');
    const out = (code, obj) => { res.writeHead(code, {'Content-Type': 'application/json'}); res.end(JSON.stringify(obj)); };
    if (!m) { if (req.url === '/api/tasks') return out(200, { tasks: svc.tasks() }); return out(404, { error: 'not_found' }); }
    const id = Number(m[1]);
    const rid = req.headers['x-request-id'] || ('auto-' + Date.now() + '-' + Math.random());
    const agent = payload.agent_id || 'anonymous';
    if (m[2] === 'claim') return out(200, svc.claim(id, agent, rid));
    return out(200, svc.complete(id, agent));
  });
});
const port = Number(process.env.PORT || 3200);
server.listen(port, '127.0.0.1', () => console.log('p19432 board service on http://127.0.0.1:' + port));
