'use strict';
/** Apply the reference solution onto the initial workspace. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const pairs = [
  ['reference/service.js', 'workspace/server/service.js'],
  ['reference/Board.jsx', 'workspace/client/Board.jsx'],
];
for (const [src, dst] of pairs) {
  fs.copyFileSync(path.join(root, src), path.join(root, dst));
  console.log('applied', src, '->', dst);
}
