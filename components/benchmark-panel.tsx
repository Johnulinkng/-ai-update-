'use client';

import {Fragment, useMemo, useState} from 'react';
import {Check, ChevronDown, ChevronUp, Database, Filter, RefreshCw, Search, ShieldCheck, X} from 'lucide-react';
import type {BenchmarkResponse, BenchmarkScore} from '../lib/benchmark-types';
import type {ModelMeta} from '../lib/model-types';
import type {ComparisonNotes} from '../lib/comparison-notes';
import {buildRankingRows, rankRows, type RankingBoard} from '../lib/benchmark-ranking';
import '../app/benchmarks.css';

const boards = [
  {id: 'livebench', name: 'LiveBench', detail: '模型综合与分类'},
  {id: 'swebench', name: 'SWE Verified', detail: '独立 Agent 配置'},
  {id: 'aa', name: 'Artificial Analysis', detail: '已核实网页快照'},
] as const;
const columns = {
  livebench: [
    {id: 'overall', label: '综合分', detail: '官方权重还原'},
    {id: 'coding', label: 'Coding', detail: '代码修复'},
    {id: 'agentic', label: 'Agent', detail: '长程任务'},
    {id: 'reasoning', label: 'Reasoning', detail: '推理'},
    {id: 'research', label: '研究', detail: '研究报告'},
    {id: 'data-analysis', label: '数据分析', detail: '表格与分析'},
  ],
  swebench: [{id: 'swe', label: 'SWE 得分', detail: 'Verified · 已解决比例'}],
  aa: [
    {id: 'coding', label: 'Coding', detail: 'FrontierCode-AA 2.0'},
    {id: 'agentic', label: 'Agent', detail: 'Terminal-Bench 4.0'},
    {id: 'reasoning', label: 'Reasoning', detail: 'HLE-Diamond'},
    {id: 'automation', label: '工作流', detail: 'AutomationBench-AA'},
    {id: 'hard-reasoning', label: '物理推理', detail: 'CritPt v2 Hard'},
  ],
};
const statusName = {live: '来源已核验', cached: '已归档快照', unavailable: '暂不可用'};
const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
const formatScore = (score?: BenchmarkScore) => score && Number.isFinite(score.value)
  ? new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 2}).format(score.value) : '—';
function dateLabel(value?: string) {
  if (!value) return '未披露';
  const d = new Date(value);
  return Number.isNaN(d.valueOf()) ? value : new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(d);
}

type Props = {
  board: RankingBoard; onBoardChange: (board: RankingBoard) => void;
  notes: ComparisonNotes | null; notesError: string; releaseModels?: ModelMeta[];
  data: BenchmarkResponse | null; loading: boolean; error: string; onRefresh: () => void;
  selected: string[]; onSelectedChange: (ids: string[]) => void;
};

export function BenchmarkPanel({board, onBoardChange, notes, notesError, releaseModels = [], data, loading, error, onRefresh, selected, onSelectedChange}: Props) {
  const [query, setQuery] = useState('');
  const [currentOnly, setCurrentOnly] = useState(false);
  const [selectedOnly, setSelectedOnly] = useState(false);
  const [metric, setMetric] = useState(board === 'livebench' ? 'overall' : board === 'swebench' ? 'swe' : 'coding');
  const [direction, setDirection] = useState<'desc' | 'asc'>('desc');
  const [expanded, setExpanded] = useState<{id: string; metric: string} | null>(null);
  const [limit, setLimit] = useState(24);
  const rows = useMemo(() => buildRankingRows(board, data, notes, releaseModels), [board, data, notes, releaseModels]);
  const ranked = useMemo(() => rankRows(rows, metric, direction), [rows, metric, direction]);
  const recentNames = useMemo(() => new Set(releaseModels.map(m => normalize(m.model))), [releaseModels]);
  const filtered = ranked.filter(row => (!currentOnly || recentNames.has(normalize(row.name)))
    && (!selectedOnly || selected.includes(row.selectionId))
    && [row.name, row.vendor || '', row.configuration || '', ...Object.values(row.scores).map(s => s?.configuration || '')].join(' ').toLowerCase().includes(query.toLowerCase()));
  const visible = filtered.slice(0, limit);
  const aa = notes?.snapshots.find(s => s.id === 'aa');
  const metrics = board === 'aa' ? columns.aa.map(column => ({...column, detail: aa?.metrics.find(m => m.id === column.id)?.label || column.detail})) : columns[board];
  const activeMetric = metrics.find(m => m.id === metric)!;
  const provider = data?.providers.find(p => p.id === board);
  const sourceError = board === 'aa' ? notesError : error;
  const available = board === 'aa' ? !!aa : !!data && provider?.status !== 'unavailable';
  const toggle = (id: string) => onSelectedChange(selected.includes(id) ? selected.filter(value => value !== id) : [...selected.slice(-2), id]);
  const sortBy = (id: string) => {
    if (metric === id) setDirection(value => value === 'desc' ? 'asc' : 'desc');
    else {setMetric(id); setDirection('desc');}
    setLimit(24);
  };
  const clearFilters = () => {setQuery(''); setCurrentOnly(false); setSelectedOnly(false); setLimit(24);};
  const expandedRow = expanded && rows.find(row => row.id === expanded.id);
  const expandedScore = expandedRow && expandedRow.scores[expanded!.metric];
  const rankedCount = ranked.filter(row => row.rank !== null).length;
  const scoreDetail = expandedRow && expandedScore ? <section className="benchmark-score-detail" aria-label="评测成绩来源详情">
    <div><span>成绩的出处与条件</span><button aria-label="关闭成绩详情" onClick={() => setExpanded(null)}><X size={16}/></button></div>
    <h3>{expandedRow.name} · {metrics.find(m => m.id === expanded!.metric)?.label} <b>{formatScore(expandedScore)}%</b></h3>
    <dl><div><dt>测试与版本</dt><dd>{expandedScore.benchmark} · {expandedScore.version}</dd></div><div><dt>来源中的型号</dt><dd>{expandedScore.reportedModel}</dd></div>
      <div><dt>运行档位 / 配置</dt><dd>{expandedRow.configuration || (expanded!.metric === 'overall' ? '原榜未明确披露完整运行档位' : expandedScore.configuration) || '来源未披露完整配置'}</dd></div>
      {expanded!.metric === 'overall' && <div><dt>综合分计算</dt><dd>{expandedScore.configuration}</dd></div>}
      <div><dt>评测 / 提交日期</dt><dd>{expandedScore.evaluatedAt || '来源未明确披露'}</dd></div></dl>
    {expandedScore.note && <p>{expandedScore.note}</p>}
    <a href={expandedScore.sourceUrl} target="_blank" rel="noopener noreferrer">查看原始评测依据</a><a href={expandedScore.dataUrl} target="_blank" rel="noopener noreferrer">查看数据来源</a>
  </section> : null;

  return <section className="benchmark-panel benchmark-ranking" id="model-ranking" aria-label="模型分榜排名">
    <div className="benchmark-intro"><div><span className="benchmark-kicker"><Database size={16}/>按同一来源，比较同一项能力</span><h2>模型榜单，按你关心的能力排序</h2>
      <p>综合分先看全貌，分类分再看任务。切换榜单后，各自排序，保留型号、运行配置与数据日期。</p></div><button className="button secondary" onClick={onRefresh} disabled={loading}><RefreshCw size={15}/>{loading ? '正在读取' : '重读评测快照'}</button></div>
    <div className="ranking-boards" role="group" aria-label="选择独立评测榜单">{boards.map(item => <button key={item.id} aria-pressed={board === item.id} onClick={() => onBoardChange(item.id)}><strong>{item.name}</strong><span>{item.detail}</span></button>)}</div>
    <div className="ranking-context"><div><strong>{boards.find(item => item.id === board)?.name}</strong><span>{board === 'aa' ? (aa?.version || '快照待载入') + ' · 核实 ' + (aa?.checkedAt || '未提供') : '数据版本 ' + (provider?.dataDate || '未提供') + ' · ' + (provider ? statusName[provider.status] : '等待读取')}</span></div><span>{rows.length} {board === 'swebench' ? '条配置' : '款型号'} · {rankedCount} 项有{activeMetric.label}成绩</span></div>
    <div className="ranking-explanation"><ShieldCheck size={18}/><p>{board === 'livebench' ? '综合分由同版本七类原分按官方权重还原，不混入 SWE 或 AA。它是选型参考，不代表相同思考预算下的绝对胜负。' : board === 'swebench' ? '按已解决问题比例排序，每个 Agent、模型和运行配置单独保留。相同模型的不同提交不会合并。' : '这里仅比较已核实的型号与档位，覆盖并非 AA 全榜；按单项排序，不把五个测试平均成一个自造总分。'}</p></div>
    {sourceError && <div className="catalog-warning" role="alert">{sourceError}{available ? ' 当前保留上一次可读结果。' : ''}</div>}
    {!available ? <div className="empty-state"><Database size={28}/><h3>{loading ? '正在读取评测数据…' : '当前来源暂未加载'}</h3><p>可重新读取本站快照，缺失成绩保持留空。</p><button className="button secondary" onClick={onRefresh}>重新读取</button></div> : <>
      <div className="benchmark-toolbar ranking-toolbar"><label className="search-box"><Search size={17}/><input value={query} aria-label="搜索榜单型号或配置" placeholder="搜索型号、厂商或配置" onChange={e => {setQuery(e.target.value); setLimit(24);}}/>{query && <button aria-label="清空搜索" onClick={() => setQuery('')}><X size={15}/></button>}</label><label><span>排序指标</span><select aria-label="排序指标" value={metric} onChange={e => {setMetric(e.target.value); setDirection('desc'); setLimit(24);}}>{metrics.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label><button className="ranking-direction" onClick={() => setDirection(value => value === 'desc' ? 'asc' : 'desc')} aria-label={'切换为' + (direction === 'desc' ? '低分在前' : '高分在前')}>{direction === 'desc' ? <ChevronDown size={16}/> : <ChevronUp size={16}/>} {direction === 'desc' ? '高分在前' : '低分在前'}</button></div>
      <div className="benchmark-filter-row">{board !== 'swebench' && <><button aria-pressed={currentOnly} className={currentOnly ? 'active' : ''} onClick={() => {setCurrentOnly(v => !v); setLimit(24);}}><Filter size={14}/>{currentOnly && <Check size={14}/>}只看本站近期型号</button><button aria-pressed={selectedOnly} className={selectedOnly ? 'active' : ''} onClick={() => {setSelectedOnly(v => !v); setLimit(24);}}>只看已选 <span>{selected.length}</span></button></>}<button className="benchmark-reset" onClick={clearFilters}>重置筛选</button><span>{filtered.length} 条匹配 · 显示 {visible.length} 条</span></div>
      <p className="ranking-sort-status" role="status"><span>按 <strong>{activeMetric.label}</strong> {direction === 'desc' ? '从高到低' : '从低到高'}显示 · 同分并列，缺分不排名{(query || currentOnly || selectedOnly) && ' · 筛选保留全榜名次'}</span><span>点击表头排序；分数可展开，表格可左右滑动</span></p>
      {visible.length ? <div className={'benchmark-table-scroll ranking-table ranking-table-' + board} tabIndex={0} aria-label="可横向滚动的独立评测榜单"><table><caption className="sr-only">{boards.find(item => item.id === board)?.name} 按 {activeMetric.label} 排序；名次按高分优先，同分并列</caption><thead><tr><th scope="col" className="ranking-rank-col">名次</th><th scope="col" className="ranking-name-col">{board === 'swebench' ? 'Agent 与运行配置' : '模型与思考档位'}</th>{metrics.map(m => <th scope="col" key={m.id} className={m.id === 'overall' ? 'ranking-overall-col' : ''} aria-sort={metric === m.id ? direction === 'desc' ? 'descending' : 'ascending' : 'none'}><button className={'ranking-sort-header ' + (metric === m.id ? 'is-sorted' : '')} onClick={() => sortBy(m.id)} aria-label={'按' + m.label + (metric === m.id && direction === 'desc' ? '升序' : '降序') + '排序'}><span>{m.label}{metric === m.id && (direction === 'desc' ? <ChevronDown size={14}/> : <ChevronUp size={14}/>)}</span><small>{m.detail}</small></button></th>)}</tr></thead>
        <tbody>{visible.map(row => <Fragment key={row.id}><tr className={(selected.includes(row.selectionId) ? 'is-selected ' : '') + (row.rank !== null && row.rank <= 3 ? 'ranking-leading' : '')}><td className="ranking-rank-col"><span className={'ranking-rank ' + (row.rank !== null && row.rank <= 3 ? 'ranking-rank-leading' : '')}>{row.rank === null ? '—' : row.rank}</span></td><th scope="row" className="ranking-name-col"><label className="benchmark-model-select">{board !== 'swebench' && <input type="checkbox" checked={selected.includes(row.selectionId)} onChange={() => toggle(row.selectionId)} aria-label={'选择对比 ' + row.name}/>}<span><strong>{row.release?.model || row.name}</strong><small>{row.configuration || (row.kind === 'agent' ? '独立 Agent 配置' : '配置见原榜')}{row.vendor ? ' · ' + row.vendor : ''}</small>{row.release && <span className="ranking-release-date">发布 / 事件 {row.release.eventDate}</span>}</span></label></th>{metrics.map(m => {const score = row.scores[m.id];const usable = score && Number.isFinite(score.value);const opened = expanded?.id === row.id && expanded.metric === m.id;return <td key={m.id} className={m.id === 'overall' ? 'ranking-overall-col' : ''}>{usable ? <button className={'benchmark-score ' + (opened ? 'active' : '')} aria-expanded={opened} aria-label={row.name + ' ' + m.label + ' ' + formatScore(score) + '分，查看依据'} onClick={() => setExpanded(opened ? null : {id: row.id, metric: m.id})}><strong>{formatScore(score)}<em>%</em></strong>{board === 'swebench' && <small>{score.evaluatedAt || '提交日期未披露'}</small>}<ChevronDown size={12}/></button> : <span className="benchmark-missing" aria-label="暂无该指标成绩">—</span>}</td>;})}</tr>{expanded?.id === row.id && scoreDetail && <tr className="benchmark-detail-row"><td colSpan={metrics.length + 2}>{scoreDetail}</td></tr>}</Fragment>)}</tbody></table></div> : <div className="benchmark-no-results"><h3>没有匹配的成绩</h3><p>试试其他关键词或筛选条件；没有成绩不等于零分。</p><button className="button secondary" onClick={clearFilters}>清除筛选</button></div>}
      {filtered.length > visible.length && <div className="benchmark-more"><button className="button secondary" onClick={() => setLimit(value => value + 24)}>再显示 {Math.min(24, filtered.length - visible.length)} 条 <ChevronDown size={14}/></button><span>先对全部结果排序，再分批显示</span></div>}
      <p className="ranking-footnote">{board === 'aa' ? '网页快照，不是实时 API；核实日不等于逐项实验日。' : '最近成功读取 ' + dateLabel(provider?.fetchedAt) + '（北京时间）；数据版本不等于模型发布日期。'}{board !== 'swebench' && '勾选型号可加入上方三个对比位置。'}</p>
    </>}
    <details className="benchmark-methodology"><summary><span>来源、权重与数据边界</span><ChevronDown size={16}/></summary><div className="ranking-methodology">{board === 'aa' ? <><p>{aa?.limitation || '尚未取得可读的 AA 快照。'}</p>{aa?.sources.map(s => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>)}</> : <><p>{provider?.message || '来源状态尚未取得。'}</p>{provider?.license && <p>{provider.license}</p>}{provider && <><a href={provider.url} target="_blank" rel="noopener noreferrer">官方榜单与方法</a><a href={provider.dataUrl} target="_blank" rel="noopener noreferrer">机器可读原始数据</a></>}{board === 'livebench' && provider && <a href={provider.dataUrl.replace('/table.csv', '/categories.json')} target="_blank" rel="noopener noreferrer">分类与官方权重</a>}<ul>{data?.methodology.map(text => <li key={text}>{text}</li>)}</ul><div className="ranking-metric-guide">{data?.metrics.filter(m => metrics.some(col => col.id === m.id)).map(m => <p key={m.id}><strong>{m.id === 'overall' ? '综合分' : m.label}：</strong>{m.description}</p>)}</div></>}</div></details>
  </section>;
}
