import type {BenchmarkModel} from './benchmark-types';
import type {ModelMeta} from './model-types';

export const initialComparison = ['livebench:qwen4-max', 'livebench:gemini-4-carbon', 'livebench:claude-fable-5.2'];
export const normalizeModelName = (name: string) => name.normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '');

export function selectionForRelease(release: ModelMeta, benchmarks: BenchmarkModel[]) {
  return benchmarks.find(row => row.kind === 'model' && normalizeModelName(row.name) === normalizeModelName(release.model))?.id || 'release:' + release.id;
}

export function addComparison(current: string[], id: string) {
  if (current.includes(id)) return current;
  return [...current.slice(-2), id];
}

export function resolveComparisonIds(ids: string[], releases: ModelMeta[], benchmarks: BenchmarkModel[]) {
  return Array.from(new Set(ids.map(id => {
    const release = releases.find(model => 'release:' + model.id === id);
    return release ? selectionForRelease(release, benchmarks) : id;
  })));
}
