import { spawnSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';

const ports = [3000, 8787];
const windows = process.platform === 'win32';

function listeningProcesses() {
  if (windows) {
    const result = spawnSync('netstat.exe', ['-ano'], { encoding: 'utf8' });
    if (result.status !== 0) throw result.error ?? new Error('netstat could not list TCP ports.');

    return new Set(
      result.stdout.split(/\r?\n/).flatMap((line) => {
        const [protocol, address, , state, pid] = line.trim().split(/\s+/);
        const port = Number(address?.split(':').at(-1));
        return protocol === 'TCP' &&
          state === 'LISTENING' &&
          ports.includes(port) &&
          Number(pid) > 0
          ? [Number(pid)]
          : [];
      }),
    );
  }

  const pids = new Set();
  for (const port of ports) {
    const result = spawnSync('lsof', ['-nP', '-t', `-iTCP:${port}`, '-sTCP:LISTEN'], {
      encoding: 'utf8',
    });
    if (result.error) throw result.error;
    if (result.status !== 0 && (result.status !== 1 || result.stderr.trim())) {
      throw new Error(result.stderr.trim() || 'lsof could not list TCP ports.');
    }
    for (const pid of result.stdout.trim().split(/\s+/).map(Number)) {
      if (pid > 0) pids.add(pid);
    }
  }
  return pids;
}

try {
  for (const pid of listeningProcesses()) {
    try {
      process.kill(pid, windows ? 'SIGKILL' : 'SIGTERM');
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  }

  for (let attempt = 0; attempt < 20 && listeningProcesses().size; attempt++) {
    await setTimeout(150);
  }

  const remaining = listeningProcesses();
  if (remaining.size)
    throw new Error(`Ports still occupied by PID(s) ${[...remaining].join(', ')}.`);
  console.log(`Ports ${ports.join(' and ')} are free. Run pnpm dev to start Yalda.`);
} catch (error) {
  console.error(`Could not reset the Yalda dev ports. ${error.message}`);
  process.exitCode = 1;
}
