/**
 * Starts the BYRA API (with auto-restart) and the Vite dev server together.
 * No extra dependencies — just Node's child_process.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';

for (const dir of ['server', 'client']) {
  if (!existsSync(path.join(root, dir, 'node_modules'))) {
    console.error(`\n  Missing dependencies in ./${dir}. Run "npm run setup" first.\n`);
    process.exit(1);
  }
}

const colors = { api: '\x1b[38;5;177m', web: '\x1b[38;5;155m', reset: '\x1b[0m' };
const procs = [];

function run(name, cmd, args, cwd, shell = false) {
  const env = { ...process.env, FORCE_COLOR: '1' };
  delete env.NO_COLOR;
  const p = spawn(cmd, args, { cwd, shell, env });
  const tag = `${colors[name]}[${name}]${colors.reset} `;
  const pipe = (stream, out) => {
    let buf = '';
    stream.on('data', (d) => {
      buf += d.toString();
      const lines = buf.split(/\r?\n/);
      buf = lines.pop();
      for (const l of lines) out.write(tag + l + '\n');
    });
  };
  pipe(p.stdout, process.stdout);
  pipe(p.stderr, process.stderr);
  p.on('exit', (code) => {
    console.log(`${tag}exited with code ${code}`);
    shutdown(code ?? 0);
  });
  procs.push(p);
}

let stopping = false;
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const p of procs) {
    if (p.exitCode === null) {
      if (isWin) spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' });
      else p.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(code), 300);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

console.log('\n  \x1b[1mBYRA\x1b[0m — starting API on :5000 and app on :5173 …\n');
// Watch only our own source — antivirus scans of node_modules must not trigger restarts.
run('api', process.execPath, ['--watch-path=./src', 'src/index.js'], path.join(root, 'server'));
if (isWin) run('web', 'npx vite --open', [], path.join(root, 'client'), true);
else run('web', 'npx', ['vite', '--open'], path.join(root, 'client'));
