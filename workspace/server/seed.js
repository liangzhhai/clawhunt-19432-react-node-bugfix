'use strict';
/** Seed data used by serve.js and by verifier (fictional, no production data). */
const SEED = {
  tasks: [
    { id: 1, title: 'A', status: 'pending', assigned_to: null },
    { id: 2, title: 'B', status: 'pending', assigned_to: null },
    { id: 3, title: 'C', status: 'pending', assigned_to: null },
    { id: 4, title: 'D', status: 'completed', assigned_to: null },
    { id: 5, title: 'E', status: 'cancelled', assigned_to: null },
  ],
  claims: [],
};
module.exports = { SEED };
