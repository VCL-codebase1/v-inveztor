import { spawn } from 'node:child_process';

const compiler = spawn(
  process.execPath,
  [
    'node_modules/typescript/bin/tsc',
    '-p',
    'tsconfig.build.json',
    '--watch',
    '--preserveWatchOutput',
  ],
  { stdio: 'inherit' },
);
const server = spawn(process.execPath, ['--watch', '--env-file-if-exists=.env', 'dist/main.js'], {
  stdio: 'inherit',
});

function stop(signal = 'SIGTERM') {
  compiler.kill(signal);
  server.kill(signal);
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => stop(signal));
}

for (const child of [compiler, server]) {
  child.once('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
    stop();
  });
  child.once('exit', (code) => {
    if (code) process.exitCode = code;
    stop();
  });
}
