// Runs both apps together. Open http://localhost:3000 — Progress Pad serves /progress-pad
// and passes /memo-pad through to Memo Pad's own server on port 5173.
import { spawn } from 'node:child_process';

const apps = [
  { name: 'memo-pad', color: 35 },
  { name: 'progress-pad', color: 36 },
];

const children = apps.map(({ name, color }) => {
  const child = spawn('npm', ['run', 'dev', '-w', name], { stdio: ['inherit', 'pipe', 'pipe'], detached: true });
  const tag = `\x1b[${color}m[${name}]\x1b[0m `;
  const relay = stream => data => stream.write(String(data).replace(/^(?=.)/gm, tag));
  child.stdout.on('data', relay(process.stdout));
  child.stderr.on('data', relay(process.stderr));
  child.on('exit', code => { console.log(`${tag}exited (${code})`); shutdown(code ?? 0); });
  return child;
});

let stopping = false;
function shutdown(code) {
  if (stopping) return;
  stopping = true;
  // Each app runs in its own process group, so this also stops the Next.js servers underneath npm.
  for (const child of children) {
    try { process.kill(-child.pid, 'SIGTERM'); } catch { /* already gone */ }
  }
  process.exit(code);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
process.on('SIGHUP', () => shutdown(0));
console.log('\nProgress Today → http://localhost:3000  (Progress Pad: /progress-pad, Memo Pad: /memo-pad)\n');
