import React, { useState, useEffect, useRef } from 'react';

/**
 * p19432 REFERENCE SOLUTION client: stable idempotency key + explicit conflict surfacing.
 */
export default function Board() {
  const [tasks, setTasks] = useState([]);
  const [message, setMessage] = useState('');
  const requestSeq = useRef(0);

  async function refresh() {
    const d = await fetch('/api/tasks').then(r => r.json());
    setTasks(d.tasks || []);
  }

  useEffect(() => { refresh(); }, []);

  function nextRequestId() {
    requestSeq.current += 1;
    return 'web-' + Date.now() + '-' + requestSeq.current;
  }

  async function claim(id) {
    const requestId = nextRequestId();
    const res = await fetch('/api/tasks/' + id + '/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Request-Id': requestId },
      body: JSON.stringify({ agent_id: 'web-ui' }),
    });
    const data = await res.json();
    if (data.ok) setMessage('claimed by ' + data.agent_id);
    else if (data.error === 'task_not_available') setMessage('conflict: task_not_available');
    else setMessage('rejected: ' + (data.error || 'unknown'));
    await refresh();
  }

  async function complete(id) {
    const res = await fetch('/api/tasks/' + id + '/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_id: 'web-ui' }),
    });
    const data = await res.json();
    setMessage(data.ok ? 'completed' : 'rejected: ' + (data.error || 'unknown'));
    await refresh();
  }

  return (
    <main>
      <h1>Shared ticket board</h1>
      <p role="status">{message}</p>
      <ul>
        {tasks.map(t => (
          <li key={t.id}>
            {t.title} [{t.status}]
            <button onClick={() => claim(t.id)}>claim</button>
            <button onClick={() => complete(t.id)}>complete</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
