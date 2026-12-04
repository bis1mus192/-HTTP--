const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');
const root = path.join(__dirname, '..');
const child = spawn(process.execPath, [require.resolve('nodemon/bin/nodemon.js'), '--watch', 'app.js', '--watch', 'data.js', 'app.js'], {
  cwd: root, env: { ...process.env, PORT: '0' }, windowsHide: true,
  detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe']
});
let starts = 0;
let finished = false;
const log = [];
const timer = setTimeout(() => finish('FAIL: restart timeout'), 60000);
function finish(error) {
  if (finished) return;
  finished = true;
  clearTimeout(timer);
  log.push(error || 'PASS: nodemon started the server, detected data.js mtime change and restarted it.');
  fs.mkdirSync(path.join(root, 'evidence'), { recursive: true });
  fs.writeFileSync(path.join(root, 'evidence/autorestart.txt'), log.join('\n') + '\n');
  console.log(log.join('\n'));
  const done = () => { process.exitCode = error ? 1 : 0; };
  // Close only the process tree created by this check.
  if (process.platform === 'win32') execFile('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }, done);
  else { process.kill(-child.pid, 'SIGTERM'); done(); }
}
child.on('error', error => finish('FAIL: ' + error.message));
child.stdout.on('data', chunk => {
  const text = chunk.toString();
  log.push(text.trim());
  if (!text.includes('Сотрудники:')) return;
  starts++;
  if (starts === 1) setTimeout(() => {
    const now = new Date();
    fs.utimesSync(path.join(root, 'data.js'), now, now);
  }, 1000);
  else finish();
});
child.stderr.on('data', chunk => log.push(chunk.toString().trim()));
child.on('exit', code => { if (!finished) finish('FAIL: early exit ' + code); });
