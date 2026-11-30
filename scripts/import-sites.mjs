import { spawnSync } from 'node:child_process';
import { access, link, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const contentDir = fileURLToPath(new URL('../content/', import.meta.url));
const catalogs = {
  records: { field: 'date', pattern: /^20\d{2}-\d{2}-\d{2}$/ },
  models: { field: 'id', pattern: /^[a-z][a-z0-9-]{2,99}$/ },
  reports: { field: 'id', pattern: /^[a-z][a-z0-9-]{2,79}$/ },
};

async function readInput() {
  if (process.stdin.isTTY) {
    spawnSync('stty', ['-echo'], { stdio: 'inherit' });
    console.log('Ready for Sites import JSON on stdin (input is hidden).');
  }
  try {
    let input = '';
    for await (const chunk of process.stdin) {
      input += chunk;
      if (input.includes('\n')) break;
    }
    return JSON.parse(input);
  } finally {
    if (process.stdin.isTTY) spawnSync('stty', ['echo'], { stdio: 'inherit' });
  }
}

async function importContent() {
  const { origin, token } = await readInput();
  const base = new URL(origin);
  if (base.protocol !== 'https:' || !base.hostname.endsWith('.chatgpt.site') ||
      base.pathname !== '/' || base.search || base.hash || base.username || base.password ||
      typeof token !== 'string' || !token.trim()) {
    throw new Error('Expected a Sites HTTPS origin and its service credential.');
  }
  const get = async (path) => {
    const response = await fetch(new URL('/api/' + path, base), {
      headers: { 'OAI-Sites-Authorization': 'Bearer ' + token },
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    }).catch(() => null);
    if (!response?.ok) throw new Error('Could not read ' + path + ' (' + (response?.status ?? 'connection failed') + ').');
    return response.json();
  };

  const names = Object.keys(catalogs);
  const before = await Promise.all(names.map(get));
  const replaceBenchmarks = process.argv.includes('--replace-benchmarks');
  const work = [];
  for (const [index, name] of names.entries()) {
    const { field, pattern } = catalogs[name];
    const items = before[index][name];
    if (!Array.isArray(items)) throw new Error('Invalid ' + name + ' catalog.');
    const keys = items.map(item => item[field]);
    if (keys.some(key => typeof key !== 'string' || !pattern.test(key)) ||
        new Set(keys).size !== keys.length) {
      throw new Error('Invalid or repeated key in ' + name + ' catalog.');
    }
    for (const key of keys) work.push({ name, file: key, endpoint: name + '/' + key, field });
  }
  work.push(
    { name: 'benchmarks', file: 'snapshot', endpoint: 'benchmarks' },
    { name: 'benchmarks', file: 'notes', endpoint: 'benchmarks/notes' },
  );
  const pending = (await Promise.all(work.map(async (job) => {
    const destination = join(contentDir, job.name, job.file + '.json');
    const replace = replaceBenchmarks && job.name === 'benchmarks';
    if (!replace) {
      try {
        await access(destination);
        return null;
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
    return { ...job, destination, replace };
  }))).filter(Boolean);
  for (let i = 0; i < pending.length; i += 8) {
    await Promise.all(pending.slice(i, i + 8).map(async (job) => {
      const data = await get(job.endpoint);
      if (job.field && data[job.field] !== job.file) throw new Error('Identifier mismatch for ' + job.endpoint + '.');
      job.data = data;
    }));
  }
  const after = await Promise.all(names.map(get));
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    throw new Error('A source catalog changed while exporting. Run the import again.');
  }

  for (const name of [...names, 'benchmarks']) {
    await mkdir(join(contentDir, name), { recursive: true });
  }
  let imported = 0;
  for (const { destination, data, replace } of pending) {
    const temporary = destination + '.' + process.pid + '.tmp';
    await writeFile(temporary, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
    try {
      if (replace) await rename(temporary, destination);
      else await link(temporary, destination);
      imported++;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    } finally {
      await rm(temporary, { force: true });
    }
  }
  const sourceCounts = Object.fromEntries(names.map((name, index) => [name, before[index][name].length]));
  console.log(JSON.stringify({ sourceCounts, imported, skipped: work.length - imported }));
}

importContent().catch((error) => {
  const message = error instanceof SyntaxError ? 'Invalid JSON in input or server response.' : error.message;
  console.error('Import failed. ' + message);
  process.exitCode = 1;
});
