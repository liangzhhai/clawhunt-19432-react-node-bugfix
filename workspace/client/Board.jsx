import React, { useState, useEffect } from 'react';

/**
 * p19432 initial workspace client: shared ticket board (DEFECTIVE).
 * Missing: stable idempotency header per mutation, explicit conflict-code surfacing.
 */
export default function Board() {
  const [tasks, setTasks] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/api/tasks').then(r => r.json()).then(d => setTasks(d.tasks || []));
  }, []);

  async function claim(id) {
    const res = await fetch('/api/tasks/' + id + '/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_id: 'web-ui' }),
    });
    const data = await res.json();
    // DEFECT: no stable request id, no conflict-code distinction
    setMessage(data.ok ? 'ok' : 'failed');
    const d = await fetch('/api/tasks').then(r => r.json());
    setTasks(d.tasks || []);
  }

  async function complete(id) {
    await fetch('/api/tasks/' + id + '/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_id: 'web-ui' }),
    });
    const d = await fetch('/api/tasks').then(r => r.json());
    setTasks(d.tasks || []);
  }

  return (
    <main>
      <h1>Shared ticket board</h1>
      <p>{message}</p>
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
