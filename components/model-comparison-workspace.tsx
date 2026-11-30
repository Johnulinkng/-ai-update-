'use client';

import {ArrowUpRight, RefreshCw, GitCompareArrows} from 'lucide-react';
import type {BenchmarkModel, BenchmarkResponse, MetricId} from '../lib/benchmark-types';
import type {ModelMeta} from '../lib/model-types';
import type {ComparisonNotes} from '../lib/comparison-notes';
import {initialComparison, normalizeModelName, selectionForRelease} from '../lib/comparison-models';
import '../app/model-comparison.css';

type Props = {
  source: 'livebench' | 'aa' | 'official';
  onSourceChange: (source: 'livebench' | 'aa' | 'official') => void;
  data: BenchmarkResponse | null;
  notes: ComparisonNotes | null;
  releaseModels: ModelMeta[];
  selected: string[];
  onSelect: (ids: string[]) => void;
  loading: boolean;
  error: string;
  notesError: string;
  onRefresh: () => void;
  onOpenRelease: (id: string) => void;
  onOpenRanking: () => void;
};
type Choice = {id: string; name: string; release?: ModelMeta; benchmark?: BenchmarkModel};
const core: {id: MetricId; label: string; description: string}[] = [
  {id: 'coding', label: 'Coding', description: '写代码与修改代码库'},
  {id: 'agentic', label: 'Agent', description: '使用工具完成多步骤任务'},
  {id: 'reasoning', label: 'Reasoning', description: '逻辑、知识与复杂推理'},
];
const extra: {id: MetricId; label: string}[] = [
  {id: 'research', label: '研究'}, {id: 'data-analysis', label: '数据分析'},
];
const shortDate = (value: string) => new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
}).format(new Date(value));
const number = (value?: number | null) => typeof value === 'number' ? new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 2}).format(value) : '未收录';

function Sources({items}: {items: {title: string; url: string}[]}) {
  return <div className="comparison-links">{items.filter(item => item.url.startsWith('https://')).map(item => (
    <a key={item.title + item.url} href={item.url} target="_blank" rel="noopener noreferrer">{item.title}<ArrowUpRight size={12}/></a>
  ))}</div>;
}

export function ModelComparisonWorkspace(props: Props) {
  const {data, notes, releaseModels, selected, onSelect, loading, onRefresh, onOpenRelease} = props;
  const {source, onSourceChange: setSource} = props;
  const allRows = data?.models || [];
  const choices: Choice[] = allRows.filter(row => row.kind === 'model' || selected.includes(row.id)).map(row => ({
    id: row.id, name: row.name, benchmark: row,
    release: row.kind === 'model' ? releaseModels.find(model => normalizeModelName(model.model) === normalizeModelName(row.name)) : undefined,
  }));
  for (const release of releaseModels) {
    if (!choices.some(choice => choice.release?.id === release.id)) {
      choices.push({id: 'release:' + release.id, name: release.model, release});
    }
  }
  for (const id of selected) {
    if (!choices.some(choice => choice.id === id)) {
      const release = releaseModels.find(model => 'release:' + model.id === id);
      choices.push({id, name: release?.model || id.replace(/^(release|livebench):/, ''), release});
    }
  }
  const liveProvider = data?.providers.find(provider => provider.id === 'livebench');
  const snapshot = notes?.snapshots.find(item => item.id === 'aa');
  const liveMissingLabel = loading && !data ? '读取中' : liveProvider?.status === 'unavailable' || (!data && props.error) ? '来源暂不可用' : '未收录';
  const featured = initialComparison.every(id => selected.includes(id)) && selected.length === 3;
  const chooseSlot = (index: number, id: string) => {
    const next = [...selected];
    const previousIndex = next.indexOf(id);
    if (previousIndex >= 0) [next[index], next[previousIndex]] = [next[previousIndex], next[index]];
    else next[index] = id;
    onSelect(next.filter(Boolean));
  };
  const chooseLeaders = () => {
    setSource('livebench');
    onSelect(allRows.filter(row => row.kind === 'model' && row.scores.overall)
      .sort((a, b) => b.scores.overall!.value - a.scores.overall!.value).slice(0, 3).map(row => row.id));
  };

  return <section className="comparison-workspace" id="model-comparison" aria-label="新发布与头部模型对比">
    <header className="comparison-heading"><div><span className="comparison-eyebrow"><GitCompareArrows size={15}/>模型对比</span><h2>新发布与头部模型，放在一起看</h2><p>选三个型号，先看写代码、做任务和推理，再打开具体测试。</p></div>
      <button className="button secondary" onClick={onRefresh} disabled={loading}><RefreshCw size={14}/>{loading ? '正在读取' : '重读快照'}</button>
    </header>
    <div className="comparison-controls"><div className="comparison-source-tabs" role="group" aria-label="选择对比证据">
      <button aria-pressed={source === 'livebench'} onClick={() => setSource('livebench')}>LiveBench <small>归档快照</small></button>
      <button aria-pressed={source === 'aa'} disabled={!snapshot} onClick={() => setSource('aa')}>Artificial Analysis <small>核实快照</small></button>
      <button aria-pressed={source === 'official'} disabled={!notes} onClick={() => setSource('official')}>官方资料</button>
    </div><div className="comparison-presets"><button onClick={() => onSelect([...initialComparison])}>本次三款</button><button disabled={!data} onClick={chooseLeaders}>LiveBench 综合前三</button><button className="comparison-ranking-jump" onClick={props.onOpenRanking}>完整排名与排序</button></div></div>
    <div className="comparison-context" aria-live="polite">{source === 'livebench' ? <><strong>LiveBench 2.0</strong><span>数据版本 {liveProvider?.dataDate || '读取中'} · {liveProvider?.status === 'cached' ? '已归档快照' : liveProvider?.status === 'live' ? '源已读取' : '等待来源'}{liveProvider && ' · 最近成功读取 ' + shortDate(liveProvider.fetchedAt) + ' 北京时间'}</span></> : source === 'aa' ? <><strong>{snapshot?.version}</strong><span>核实 {snapshot?.checkedAt} · 逐项评测日期未披露</span></> : <><strong>厂商发布与模型说明</strong><span>核实 {notes?.checkedAt} · 成绩条件见各条来源</span></>}</div>
    {props.error && <div className="catalog-warning" role="alert">{props.error}{data && ' 当前保留上次读取结果。'}</div>}
    {props.notesError && <p className="comparison-warning" role="alert">{props.notesError}</p>}
    {loading && !data && <p className="comparison-loading" role="status">正在读取榜单，型号与分数将在返回后显示。</p>}
    {selected.length > 1 && <p className="comparison-mobile-hint">左右滑动查看另外两款，或更换型号。</p>}
    <div className="comparison-cards" tabIndex={0} aria-label="三款模型成绩对比，可横向滚动">{selected.map((id, index) => {
      const choice = choices.find(item => item.id === id)!;
      const releaseId = choice.release?.id || (id.startsWith('release:') ? id.slice(8) : '');
      const note = notes?.modelNotes.find(item => item.modelId === releaseId);
      const aaModel = snapshot?.models.find(item => item.modelId === releaseId);
      const verifiedConfig = notes?.livebenchConfigurations.find(item => item.name === choice.benchmark?.name && item.version === choice.benchmark?.scores.coding?.version && core.every(metric => item[metric.id as 'coding' | 'agentic' | 'reasoning'] === choice.benchmark?.scores[metric.id]?.value));
      return <article className="comparison-card" key={index}>
        <label className="comparison-model-picker"><span>比较型号 {index + 1}</span><select aria-label={'选择比较型号 ' + (index + 1)} value={id} onChange={event => chooseSlot(index, event.target.value)}>{choices.map(option => <option key={option.id} value={option.id}>{option.release?.model || option.name}{option.benchmark?.kind === 'agent' ? ' · Agent 配置' : ''}</option>)}</select></label>
        <div className="comparison-model-meta">{choice.release ? <><span>{choice.release.vendor}</span><span>{choice.release.availability} · {choice.release.eventDate}</span></> : <span>{choice.benchmark?.kind === 'agent' ? '具体 Agent 提交' : '榜单原始型号'}</span>}</div>
        <p className="comparison-configuration">{source === 'livebench' ? choice.benchmark ? (verifiedConfig ? '运行档位 ' + verifiedConfig.configuration + ' · 核实 ' + notes?.checkedAt : '具体配置请查该榜原始记录') : (liveMissingLabel === '未收录' ? '这一精确型号尚无 LiveBench 成绩' : liveMissingLabel) : source === 'aa' ? aaModel ? '运行档位 ' + aaModel.configuration : '这一精确型号尚无 AA 快照成绩' : '发布方资料 · 测试配置逐项标明'}</p>
        {source === 'official' ? <div className="comparison-official"><p>{note?.official || '当前研究笔记暂未收录这一型号的官方对照材料。'}</p>{note?.figures.map(figure => <div key={figure.label}><span>{figure.label}</span><strong>{figure.value}</strong><small>{figure.configuration}</small></div>)}{note && <Sources items={note.sources}/>}</div> : <>
          {source === 'livebench' && <div className="comparison-overall-score"><span>LiveBench 综合分<small>同版本官方权重还原</small></span><strong>{typeof choice.benchmark?.scores.overall?.value === 'number' ? <>{number(choice.benchmark.scores.overall.value)}<small>%</small></> : liveMissingLabel}</strong></div>}
          <dl className="comparison-main-scores">{core.map(metric => {
            const value = source === 'livebench' ? choice.benchmark?.scores[metric.id]?.value : aaModel?.scores[metric.id];
            const definition = source === 'livebench' ? data?.metrics.find(item => item.id === metric.id) : snapshot?.metrics.find(item => item.id === metric.id);
            return <div key={metric.id} className={typeof value === 'number' ? '' : 'is-missing'}><dt><span>{metric.label}</span><small>{source === 'aa' ? definition?.label : metric.description}</small></dt><dd>{typeof value === 'number' ? number(value) : source === 'livebench' ? liveMissingLabel : '未收录'}{typeof value === 'number' && <small>%</small>}</dd></div>;
          })}</dl>
          <dl className="comparison-extra-scores">{(source === 'livebench' ? extra : [{id: 'automation', label: '工作流'}, {id: 'hard-reasoning', label: '物理推理'}]).map(metric => <div key={metric.id}><dt>{metric.label}</dt><dd>{number(source === 'livebench' ? choice.benchmark?.scores[metric.id as MetricId]?.value : aaModel?.scores[metric.id])}</dd></div>)}</dl>
          {featured && note && <p className="comparison-verdict">{note.verdict}<small>判断核实于 {notes?.checkedAt}</small></p>}
        </>}
        {choice.release && <button className="comparison-release-link" onClick={() => onOpenRelease(choice.release!.id)}>版本、接入与来源 <ArrowUpRight size={13}/></button>}
      </article>;
    })}</div>
    {selected.length < 3 && <button className="comparison-fill" onClick={() => onSelect([...initialComparison])}>恢复三款默认比较</button>}
    {source === 'livebench' ? <div className="comparison-source-note"><p>分类来自同一版本榜单，型号与思考档位分别保留。可重新读取本站归档的评测快照，尚未收录的型号继续显示缺分。</p><Sources items={[{title: '原始 CSV', url: liveProvider?.dataUrl || 'https://livebench.ai/'}, {title: '分类与官方权重', url: liveProvider?.dataUrl.replace('/table.csv', '/categories.json') || 'https://livebench.ai/'}]}/></div> : source === 'aa' && snapshot ? <div className="comparison-source-note"><p>{snapshot.limitation}</p><Sources items={snapshot.sources}/></div> : null}
    {featured && notes && <div className="comparison-takeaways">{notes.takeaways.map(item => <article key={item.title}><h3>{item.title}</h3><p>{item.body}</p></article>)}</div>}
    {releaseModels.length > 0 && <div className="comparison-recent"><span>最近发布与开放</span>{releaseModels.slice(0, 4).map(model => <button key={model.id} onClick={() => onOpenRelease(model.id)}>{model.model}<small>{model.eventDate.slice(5)} · {model.eventType}</small><ArrowUpRight size={12}/></button>)}</div>}
    {notes && <details className="comparison-evidence"><summary>怎么看这些分数，以及 Qwen4 的其他实测</summary><ul>{notes.caveats.map(text => <li key={text}>{text}</li>)}</ul>{notes.additionalEvidence.map(item => <article key={item.title}><h3>{item.title}</h3><p>{item.body}</p><Sources items={item.sources}/></article>)}</details>}
  </section>;
}
