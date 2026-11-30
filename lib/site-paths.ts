type Collection = 'records' | 'reports' | 'models' | 'benchmarks';

// A relative Vite base keeps the same build usable at a domain root and under a Pages repository path.
export function homePath(): string {
  return new URL(import.meta.env.BASE_URL, window.location.href).pathname;
}

export function contentPath(collection: Collection, name = 'index', extension: 'json' | 'md' = 'json'): string {
  return `${homePath()}data/${collection}/${encodeURIComponent(name)}.${extension}`;
}
