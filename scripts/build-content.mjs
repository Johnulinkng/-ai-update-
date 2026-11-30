import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { comparisonNotesSchema } from '../lib/comparison-notes.ts';

const contentRoot = fileURLToPath(new URL('../content/', import.meta.url));
const outputRoot = fileURLToPath(new URL('../public/data/', import.meta.url));
const previousHost = 'ai-daily-hans-20261104.tangibbon.chatgpt.site';

const text = z.string().trim().min(1).max(12000);
const texts = z.array(text);
const day = z.string().regex(/^20\d{2}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(value);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}, 'Invalid calendar date');
const slug = z.string().regex(/^[a-z][a-z0-9-]{0,99}$/);
const url = z.string().url().refine(value => {
  const parsed = new URL(value);
  return parsed.protocol === 'https:' && !parsed.username && !parsed.password;
}, 'Expected HTTPS URL without credentials');
const source = z.object({ title: text, url, date: text.optional() });
const note = z.object({
  title: text,
  label: text.optional(),
  body: text,
  meaning: text.optional(),
  limit: text.optional(),
  sources: z.array(source).optional(),
});
const daily = z.object({
  date: day, title: text, subtitle: text, tags: texts, summary: texts.min(1),
  sections: z.array(z.object({ id: slug, title: text, kicker: text, items: z.array(note) })).min(1),
  glossary: z.array(z.object({ term: text, explanation: text })),
});
const model = z.object({
  id: slug, kind: z.literal('model-release'), model: text, family: text, vendor: text,
  eventDate: day, checkedAt: day, dateBasis: z.enum(['发布日', '首次核实日', '材料更新日']),
  eventType: z.enum(['新模型', '版本迭代', '开放权重', '系统卡更新']),
  availability: z.enum(['公开可用', '逐步开放', '受限访问', '研究预览']),
  summary: text, previousModel: text, modalities: texts.min(1), changes: texts.min(1),
  useCases: texts.min(1), limits: texts.min(1), sources: z.array(source.extend({ date: text })).min(1),
  comparison: z.object({ capability: text, access: text, cost: text, evidence: text }),
}).refine(value => value.checkedAt >= value.eventDate, {
  path: ['checkedAt'], message: 'The verification date precedes the event date',
});
const dimension = z.object({
  id: slug, title: text, question: text, thesis: text, momentum: text, stage: text,
  signals: texts, implications: texts, limits: texts, watchNext: texts,
  evidence: z.array(source.extend({
    date: text, kind: z.enum(['paper', 'conference', 'official', 'viewpoint']), note: text,
  })),
});
const report = z.object({
  id: slug, kind: z.enum(['research', 'monthly']), date: day, title: text, subtitle: text,
  period: text, summary: texts.min(1), methodology: text,
  dimensions: z.array(dimension).min(1),
  events: z.array(z.object({
    id: slug, title: text, date: day, endDate: day.optional(),
    status: z.enum(['已举行', '即将举行', '已发布']), type: text, summary: text, url,
  })),
}).refine(value => value.kind !== 'monthly' || /^monthly-20\d{2}-(0[1-9]|1[0-2])$/.test(value.id), {
  path: ['id'], message: 'Monthly report ID must use monthly-YYYY-MM',
});
const metricId = z.enum(['coding', 'agentic', 'reasoning', 'swe', 'research', 'data-analysis', 'overall']);
const snapshot = z.object({
  fetchedAt: text,
  providers: z.array(z.object({
    id: text, name: text, status: z.enum(['live', 'cached', 'unavailable']), url, dataUrl: url,
    fetchedAt: text, dataDate: day.optional(), message: text, license: text.optional(),
  })),
  metrics: z.array(z.object({
    id: metricId, label: text, description: text, benchmark: text, providerId: text, higherIsBetter: z.literal(true),
  })),
  models: z.array(z.object({
    id: text, name: text, vendor: text.optional(), kind: z.enum(['model', 'agent']),
    scores: z.record(metricId, z.object({
      value: z.number().finite().min(0).max(100), unit: z.literal('%'), benchmark: text, version: text,
      sourceUrl: url, dataUrl: url, reportedModel: text, configuration: text,
      evaluatedAt: day.optional(), providerId: text, note: text.optional(),
    })),
  })),
  methodology: texts,
});

function unique(items, key, location) {
  if (new Set(items.map(item => item[key])).size !== items.length) {
    throw new Error(location + ' contains repeated ' + key + ' values.');
  }
}

async function loadContent(path, schema) {
  const raw = await readFile(join(contentRoot, path), 'utf8');
  let data;
  try {
    data = JSON.parse(raw);
  } catch (error) {
    throw new Error(path + ' is not valid JSON.', { cause: error });
  }
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error(path + '\n' + result.error.issues.map(issue =>
      '  ' + issue.path.join('.') + ' ' + issue.message).join('\n'));
  }
  return data;
}

async function collection(name, schema, key) {
  const directory = join(contentRoot, name);
  const filenames = (await readdir(directory)).filter(file => file.endsWith('.json')).sort();
  return Promise.all(filenames.map(async file => {
    const entry = await loadContent(name + '/' + file, schema);
    if (file !== entry[key] + '.json') throw new Error(name + '/' + file + ' does not match its ' + key + '.');
    return entry;
  }));
}

function readingLink(value) {
  const parsed = new URL(value);
  if (parsed.hostname === previousHost && parsed.pathname === '/') return './' + parsed.search + parsed.hash;
  return value;
}

function publicLinks(value) {
  if (Array.isArray(value)) return value.map(publicLinks);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) =>
      [key, key === 'url' && typeof entry === 'string' ? readingLink(entry) : publicLinks(entry)]));
  }
  return value;
}

function version(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function bulletList(items) {
  return items.map(item => '- ' + item).join('\n');
}

function markdownLink(title, href) {
  const label = title.replaceAll('[', '\\[').replaceAll(']', '\\]');
  const destination = href.startsWith('./?') ? '../..' + href.slice(1) : href;
  return '[' + label + '](<' + destination + '>)';
}

function dailyMarkdown(entry) {
  const content = [
    '# ' + entry.title,
    entry.date + '（北京时间）\n\n' + entry.subtitle,
    bulletList(entry.summary),
  ];
  for (const section of entry.sections) {
    content.push('## ' + section.title);
    for (const item of section.items) {
      content.push('### ' + item.title, ...[item.label, item.body, item.meaning, item.limit].filter(Boolean));
      if (item.sources?.length) content.push(bulletList(item.sources.map(entry =>
        markdownLink(entry.title, entry.url) + (entry.date ? ' · ' + entry.date : ''))));
    }
  }
  if (entry.glossary.length) {
    content.push('## 术语小词典', bulletList(entry.glossary.map(item => '**' + item.term + '** · ' + item.explanation)));
  }
  return content.join('\n\n') + '\n';
}

function reportMarkdown(entry) {
  const content = ['# ' + entry.title, entry.period + ' · ' + entry.date, entry.subtitle, bulletList(entry.summary)];
  for (const item of entry.dimensions) {
    content.push('## ' + item.title, item.question, item.thesis, item.momentum + ' · ' + item.stage);
    for (const [label, values] of [
      ['关键变化', item.signals], ['意义', item.implications], ['限制', item.limits], ['继续观察', item.watchNext],
    ]) {
      if (values.length) content.push('### ' + label, bulletList(values));
    }
    if (item.evidence.length) content.push('### 原始证据', bulletList(item.evidence.map(entry =>
      markdownLink(entry.title, entry.url) + ' · ' + entry.date + '\n  ' + entry.note)));
  }
  if (entry.events.length) content.push('## 会议与事件', bulletList(entry.events.map(item =>
    item.date + (item.endDate ? ' 至 ' + item.endDate : '') + ' · ' + item.status + ' · ' +
    markdownLink(item.title, item.url) + '\n  ' + item.summary)));
  content.push('## 研究方法', entry.methodology);
  return content.join('\n\n') + '\n';
}

async function build() {
  const [records, models, reports, benchmarks, notes] = await Promise.all([
    collection('records', daily, 'date'),
    collection('models', model, 'id'),
    collection('reports', report, 'id'),
    loadContent('benchmarks/snapshot.json', snapshot),
    loadContent('benchmarks/notes.json', comparisonNotesSchema),
  ]);
  for (const entry of records) unique(entry.sections, 'id', entry.date + ' sections');
  for (const entry of reports) {
    unique(entry.dimensions, 'id', entry.id + ' dimensions');
    unique(entry.events, 'id', entry.id + ' events');
  }
  unique(benchmarks.providers, 'id', 'Benchmark providers');
  unique(benchmarks.metrics, 'id', 'Benchmark metrics');
  unique(benchmarks.models, 'id', 'Benchmark models');
  const providerIds = new Set(benchmarks.providers.map(provider => provider.id));
  const metrics = new Map(benchmarks.metrics.map(metric => [metric.id, metric.providerId]));
  for (const id of metrics.values()) {
    if (!providerIds.has(id)) throw new Error('Missing benchmark provider ' + id + '.');
  }
  for (const entry of benchmarks.models) {
    for (const [key, score] of Object.entries(entry.scores)) {
      if (metrics.get(key) !== score.providerId) throw new Error('Inconsistent benchmark score for ' + entry.id + ' · ' + key + '.');
    }
  }
  console.log('Validated ' + records.length + ' daily records, ' + models.length +
    ' model events, ' + reports.length + ' reports, and ' + benchmarks.models.length + ' benchmark entries.');
  if (process.argv.includes('--check')) return;

  await rm(outputRoot, { recursive: true, force: true });
  const groups = ['records', 'models', 'reports', 'benchmarks'];
  await Promise.all(groups.map(name => mkdir(join(outputRoot, name), { recursive: true })));
  const file = (path, data) => writeFile(join(outputRoot, path), data);
  const json = (path, value) => file(path, JSON.stringify(value) + '\n');
  const writeEntries = async (name, entries, key, toMarkdown) => {
    for (const raw of entries) {
      const entry = publicLinks(raw);
      await json(name + '/' + entry[key] + '.json', entry);
      if (toMarkdown) await file(name + '/' + entry[key] + '.md', toMarkdown(entry));
    }
  };
  const dailyIndex = records.map(({ date, title, subtitle, tags, ...body }) =>
    ({ date, title, subtitle, tags, updatedAt: version({ date, title, subtitle, tags, ...body }) }));
  const modelIndex = models.map(({ kind, changes, useCases, limits, previousModel, comparison, sources, ...meta }) =>
    ({ ...meta, updatedAt: version({ ...meta, changes, useCases, limits, previousModel, comparison, sources }) }));
  const reportIndex = reports.map(({ id, kind, date, title, subtitle, period, dimensions, events, ...body }) => ({
    id, kind, date, title, subtitle, period,
    updatedAt: version({ id, kind, date, title, subtitle, period, dimensions, events, ...body }),
    dimensionCount: dimensions.length,
    sourceCount: new Set([...dimensions.flatMap(item => item.evidence.map(entry => entry.url)), ...events.map(item => item.url)]).size,
  }));
  const archived = {
    ...benchmarks,
    providers: benchmarks.providers.map(provider => provider.status === 'unavailable' ? provider : ({
      ...provider, status: 'cached', message: '本页使用带来源和读取时间的归档快照。' + provider.message,
    })),
  };
  await Promise.all([
    writeEntries('records', records, 'date', dailyMarkdown),
    writeEntries('models', models, 'id'),
    writeEntries('reports', reports, 'id', reportMarkdown),
    json('records/index.json', { records: dailyIndex.sort((a, b) => b.date.localeCompare(a.date)) }),
    json('models/index.json', { models: modelIndex.sort((a, b) => b.eventDate.localeCompare(a.eventDate) || a.id.localeCompare(b.id)) }),
    json('reports/index.json', { reports: reportIndex.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)) }),
    json('benchmarks/index.json', publicLinks(archived)),
    json('benchmarks/notes.json', publicLinks(notes)),
  ]);
}

build().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
