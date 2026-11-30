'use client';

import {useEffect, useState} from 'react';
import type {BenchmarkResponse} from '../lib/benchmark-types';
import type {ComparisonNotes} from '../lib/comparison-notes';
import {contentPath} from '../lib/site-paths';

export function useBenchmarkData() {
  const [data, setData] = useState<BenchmarkResponse | null>(null);
  const [notes, setNotes] = useState<ComparisonNotes | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notesError, setNotesError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    setLoading(true);
    setError('');
    setNotesError('');
    fetch(contentPath('benchmarks'), {cache: 'no-store', signal})
      .then(async response => {
        if (!response.ok) throw new Error('评测数据暂时读不到，请重试。');
        return response.json() as Promise<BenchmarkResponse>;
      })
      .then(value => { if (!signal.aborted) setData(value); })
      .catch(cause => { if (!signal.aborted) setError(cause.message); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    fetch(contentPath('benchmarks','notes'), {cache: 'no-store', signal})
      .then(async response => {
        if (!response.ok) throw new Error('官方与第三方研究笔记暂时无法读取。');
        return response.json() as Promise<ComparisonNotes>;
      })
      .then(value => { if (!signal.aborted) setNotes(value); })
      .catch(cause => { if (!signal.aborted) setNotesError(cause.message); });
    return () => controller.abort();
  }, [revision]);

  return {data, notes, loading, error, notesError, refresh: () => setRevision(value => value + 1)};
}
