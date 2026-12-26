// Runs every headless check in this folder, a few at a time, so a new *-test.js file needs no registration.
// Name some to run only those: npm test worlds course
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const only = process.argv.slice(2);
const names = fs.readdirSync(dir).filter((f) => f.endsWith('-test.js') && f !== 'net-test.js') // net-test needs a running server
  .map((f) => f.slice(0, -'-test.js'.length)).filter((n) => !only.length || only.includes(n));
const unknown = only.filter((n) => !names.includes(n));
if (unknown.length) { console.error(`No such test: ${unknown.join(', ')}`); process.exit(1); }

// Each file's output is held back and printed in one piece when it finishes.
const run = (name) => new Promise((done) => {
  const out = [], t0 = Date.now();
  const p = spawn(process.execPath, [path.join(dir, `${name}-test.js`)], { stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', (d) => out.push(d));
  p.stderr.on('data', (d) => out.push(d));
  p.on('close', (code) => {
    console.log(`\n=== ${name} (${((Date.now() - t0) / 1000).toFixed(0)} s)\n${Buffer.concat(out).toString().trimEnd()}`);
    done(code === 0);
  });
});
const queue = names.slice(), failed = [];
const worker = async () => { while (queue.length) { const n = queue.shift(); if (!(await run(n))) failed.push(n); } };
await Promise.all(Array.from({ length: Math.max(1, os.availableParallelism() - 1) }, worker));
console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : `\nAll ${names.length} test files passed`);
process.exit(failed.length ? 1 : 0);
