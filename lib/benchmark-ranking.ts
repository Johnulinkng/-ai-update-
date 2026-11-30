import type {BenchmarkResponse, BenchmarkScore} from './benchmark-types';
import type {ComparisonNotes} from './comparison-notes';
import type {ModelMeta} from './model-types';

export type RankingBoard = 'livebench' | 'swebench' | 'aa';
export type RankingRow = {
  id: string;
  selectionId: string;
  name: string;
  vendor?: string;
  kind: 'model' | 'agent';
  configuration?: string;
  release?: ModelMeta;
  scores: Partial<Record<string, BenchmarkScore>>;
};

const normalized = (name: string) => name.normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
const aaMetrics = new Set(['coding', 'agentic', 'reasoning', 'automation', 'hard-reasoning']);
const finiteScore = (score?: BenchmarkScore) => typeof score?.value === 'number' && Number.isFinite(score.value);

/** Each board keeps its own source and submission/configuration boundaries. */
export function buildRankingRows(
  board: RankingBoard,
  data: BenchmarkResponse | null,
  notes: ComparisonNotes | null,
  releases: ModelMeta[],
): RankingRow[] {
  const models = data?.models || [];
  const findRelease = (name: string) => releases.find(release => normalized(release.model) === normalized(name));

  if (board === 'aa') {
    const snapshot = notes?.snapshots.find(item => item.id === 'aa');
    if (!snapshot) return [];
    return snapshot.models.map(model => {
      const release = releases.find(item => item.id === model.modelId);
      const name = release?.model || model.modelId;
      const counterpart = models.find(item => item.kind === 'model' &&
        Object.values(item.scores).some(score => score?.providerId === 'livebench') &&
        normalized(item.name) === normalized(name));
      const modelNote = notes?.modelNotes.find(item => item.modelId === model.modelId);
      const source = modelNote?.sources.find(item => {
        try { const host = new URL(item.url).hostname; return host === 'artificialanalysis.ai' || host.endsWith('.artificialanalysis.ai'); }
        catch { return false; }
      }) || snapshot.sources[0];
      const scores: RankingRow['scores'] = {};
      for (const metric of snapshot.metrics) {
        const value = model.scores[metric.id];
        if (!aaMetrics.has(metric.id) || typeof value !== 'number' || !Number.isFinite(value)) continue;
        scores[metric.id] = {
          value, unit: '%', benchmark: metric.label, version: snapshot.version,
          sourceUrl: source.url, dataUrl: source.url, reportedModel: name,
          configuration: model.configuration, providerId: 'aa',
          note: '公开网页核实快照；核实日期 ' + snapshot.checkedAt + '，不是逐项实验日期。' + snapshot.limitation,
        };
      }
      return {
        id: 'aa:' + model.modelId, selectionId: counterpart?.id || 'release:' + model.modelId,
        name, vendor: release?.vendor, kind: 'model', release,
        configuration: model.configuration, scores,
      };
    });
  }

  return models.filter(model => board === 'livebench'
    ? model.kind === 'model' && Object.values(model.scores).some(score => score?.providerId === 'livebench')
    : model.kind === 'agent' && model.scores.swe?.providerId === 'swebench'
  ).map(model => {
    const scores = Object.fromEntries(Object.entries(model.scores).filter(([metric, score]) =>
      score?.providerId === board && (board !== 'swebench' || metric === 'swe')
    )) as RankingRow['scores'];
    const release = board === 'livebench' ? findRelease(model.name) : undefined;
    const verified = board === 'livebench' ? notes?.livebenchConfigurations.find(item =>
      item.name === model.name && item.version === model.scores.coding?.version &&
      (['coding', 'agentic', 'reasoning'] as const).every(metric =>
        item[metric] === model.scores[metric]?.value && model.scores[metric]?.version === item.version
      )
    ) : undefined;
    return {
      id: model.id, selectionId: model.id, name: release?.model || model.name,
      vendor: release?.vendor || model.vendor, kind: model.kind, release, scores,
      configuration: verified?.configuration || (board === 'swebench' ? model.scores.swe?.configuration : undefined),
    };
  });
}

/** Ranks always mean highest-score-first, independent of the requested display direction. */
export function rankRows(rows: RankingRow[], metric: string, direction: 'desc' | 'asc'): (RankingRow & {rank: number | null})[] {
  const value = (row: RankingRow) => finiteScore(row.scores[metric]) ? row.scores[metric]!.value : undefined;
  const descendingValues = rows.map(value).filter((score): score is number => score !== undefined).sort((a, b) => b - a);
  const ranks = new Map<number, number>();
  descendingValues.forEach((score, index) => { if (!ranks.has(score)) ranks.set(score, index + 1); });
  return rows.map(row => ({...row, rank: value(row) === undefined ? null : ranks.get(value(row)!)!})).sort((a, b) => {
    const av = value(a), bv = value(b);
    if (av === undefined && bv !== undefined) return 1;
    if (bv === undefined && av !== undefined) return -1;
    if (av !== undefined && bv !== undefined && av !== bv) return direction === 'desc' ? bv - av : av - bv;
    return a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id, 'en');
  });
}
