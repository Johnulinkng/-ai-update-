'use client';
import {useEffect,useMemo,useState} from 'react';
import {ArrowUpRight,Check,ChevronDown,GitCompareArrows,Search,ShieldCheck,X} from 'lucide-react';
import type {ModelMeta,ModelRelease} from '../lib/model-types';
import '../app/models.css';
import {BenchmarkPanel} from './benchmark-panel';
import {ModelComparisonWorkspace} from './model-comparison-workspace';
import {useBenchmarkData} from './use-benchmark-data';
import {contentPath} from '../lib/site-paths';
import {initialComparison,selectionForRelease,addComparison,resolveComparisonIds} from '../lib/comparison-models';
import type {RankingBoard} from '../lib/benchmark-ranking';

export function ModelsPanel(){
 const [catalog,setCatalog]=useState<ModelMeta[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,setRevision]=useState(0);
 const [query,setQuery]=useState(''),[vendor,setVendor]=useState('全部'),[selected,setSelected]=useState<string[]>([...initialComparison]),[open,setOpen]=useState<string|null>(null);
 const [panel,setPanel]=useState<'releases'|'benchmarks'>('benchmarks');
 const [rankingBoard,setRankingBoard]=useState<RankingBoard>('livebench');
 const [comparisonSource,setComparisonSource]=useState<'livebench'|'aa'|'official'>('livebench');
 const chooseRankingBoard=(board:RankingBoard)=>{setRankingBoard(board);if(board!=='swebench')setComparisonSource(board);};
 const chooseComparisonSource=(source:'livebench'|'aa'|'official')=>{setComparisonSource(source);if(source!=='official')setRankingBoard(source);};
 const benchmark=useBenchmarkData();
 const [details,setDetails]=useState<Record<string,ModelRelease>>({}),[detailError,setDetailError]=useState('');
 useEffect(()=>{const p=new URLSearchParams(window.location.search);const id=p.get('model');if(id&&/^[a-z][a-z0-9-]{2,99}$/.test(id)){setOpen(id);setPanel('releases');}if(p.get('modeltab')==='benchmarks')setPanel('benchmarks');else if(p.get('modeltab')==='releases')setPanel('releases');},[]);
 const choosePanel=(next:'releases'|'benchmarks')=>{setPanel(next);const u=new URL(window.location.href);if(next==='benchmarks')u.searchParams.set('modeltab','benchmarks');else u.searchParams.set('modeltab','releases');window.history.replaceState(null,'',u.pathname+u.search);};
 useEffect(()=>{const c=new AbortController();setLoading(true);setError('');fetch(contentPath('models'),{cache:'no-store',signal:c.signal}).then(async r=>{if(!r.ok)throw new Error('暂时读不到模型更新，请重试。');return r.json() as Promise<{models:ModelMeta[]}>;}).then(d=>{if(!c.signal.aborted){setCatalog(d.models);setLoading(false);}}).catch(e=>{if(e.name!=='AbortError'){setError(e.message);setLoading(false);}});return ()=>c.abort();},[revision]);
 const wanted=useMemo(()=>open?[open]:[],[open]);
 useEffect(()=>{const c=new AbortController();setDetailError('');const missing=wanted.filter(id=>!details[id]);if(!missing.length)return ()=>c.abort();Promise.allSettled(missing.map(async id=>{const r=await fetch(contentPath('models',id),{cache:'no-store',signal:c.signal});if(!r.ok)throw new Error('详情暂时无法读取');return await r.json() as ModelRelease;})).then(results=>{if(c.signal.aborted)return;const good=results.flatMap(r=>r.status==='fulfilled'?[r.value]:[]);setDetails(old=>({...old,...Object.fromEntries(good.map(m=>[m.id,m]))}));if(results.some(r=>r.status==='rejected'))setDetailError('部分详情暂时无法读取，可点击“重试读取”。');});return ()=>c.abort();},[wanted,revision]); // detail cache is scoped to this visit
 useEffect(()=>{
  setSelected(current=>{
   const resolved=resolveComparisonIds(current,catalog,benchmark.data?.models||[]);
   return resolved.join('|')===current.join('|')?current:resolved;
  });
 },[catalog,benchmark.data]);
 const selectComparisons=(ids:string[])=>setSelected(resolveComparisonIds(ids,catalog,benchmark.data?.models||[]));
 const vendors=Array.from(new Set(catalog.map(m=>m.vendor)));
 const filtered=catalog.filter(m=>(vendor==='全部'||m.vendor===vendor)&&[m.model,m.vendor,m.summary,...m.modalities,m.eventType].join(' ').toLowerCase().includes(query.toLowerCase()));
 const toggle=(id:string)=>{
  const model=catalog.find(item=>item.id===id);
  if(!model) return;
  const selection=selectionForRelease(model,benchmark.data?.models||[]);
  setSelected(current=>addComparison(current,selection));
  document.getElementById('model-comparison')?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 };
 const openRelease=(id:string)=>{
  setOpen(id);
  choosePanel('releases');
  const url=new URL(window.location.href);
  url.searchParams.set('model',id);
  window.history.replaceState(null,'',url.pathname+url.search);
  requestAnimationFrame(()=>document.getElementById('model-release-list')?.scrollIntoView({block:'start'}));
 };

 const lastChecked=catalog.reduce((d,m)=>m.checkedAt>d?m.checkedAt:d,'');
 return <div className="models-workspace"><div className="model-workspace-label"><span>模型观察台</span><small>按事件日期归档</small></div>
 <ModelComparisonWorkspace source={comparisonSource} onSourceChange={chooseComparisonSource} data={benchmark.data} notes={benchmark.notes} releaseModels={catalog} selected={selected} onSelect={selectComparisons} loading={benchmark.loading} error={benchmark.error} notesError={benchmark.notesError} onRefresh={benchmark.refresh} onOpenRelease={openRelease} onOpenRanking={()=>{choosePanel('benchmarks');requestAnimationFrame(()=>document.getElementById('model-ranking')?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));}}/>
 <div id="model-release-list" className="model-page-tabs" role="tablist" aria-label="模型资料视图"><button role="tab" aria-selected={panel==='releases'} onClick={()=>choosePanel('releases')}>版本动态<small>发布、变化与使用方式</small></button><button role="tab" aria-selected={panel==='benchmarks'} onClick={()=>choosePanel('benchmarks')}>完整榜单<small>更多型号 · SWE · 来源</small></button></div>
 {panel==='benchmarks'?<BenchmarkPanel key={rankingBoard} board={rankingBoard} onBoardChange={chooseRankingBoard} notes={benchmark.notes} notesError={benchmark.notesError} releaseModels={catalog} data={benchmark.data} loading={benchmark.loading} error={benchmark.error} onRefresh={benchmark.refresh} selected={selected} onSelectedChange={selectComparisons}/>:<>
 <section className="model-method"><ShieldCheck size={20}/><div><strong>只把能核实的变化放进来</strong><p>官方发布、模型卡与官方仓库优先。厂商测试单独说明；没有同条件数据，就不排高低。{lastChecked?'本批资料核实至 '+lastChecked+'（北京时间）。':''}这是定时检索记录，覆盖可能不全。</p></div><button className="button secondary" onClick={()=>{setDetails({});setRevision(n=>n+1);}}>重新读取</button></section>
 {loading?<div className="loading-state" role="status">正在读取模型更新…</div>:error?<div className="empty-state" role="alert"><p>{error}</p><button className="button primary" onClick={()=>setRevision(n=>n+1)}>重试</button></div>:<>
 <div className="model-toolbar"><label className="search-box"><Search size={16}/><input aria-label="搜索模型更新" placeholder="搜索模型、厂商或能力" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="清空模型搜索" onClick={()=>setQuery('')}><X size={14}/></button>}</label><label className="model-vendor"><span>厂商</span><select aria-label="筛选模型厂商" value={vendor} onChange={e=>setVendor(e.target.value)}><option>全部</option>{vendors.map(v=><option key={v}>{v}</option>)}</select></label></div>
 <div className="model-results"><span>{filtered.length} 条已收录更新</span><span><GitCompareArrows size={15}/>可加入上方三款能力对比</span></div>
 <div className="model-grid">{filtered.map(m=><article className={'model-card '+(selected.includes(selectionForRelease(m,benchmark.data?.models||[]))?'model-selected':'')} key={m.id}><div className="model-card-top"><span className="model-vendor-name">{m.vendor}</span><time>{m.eventDate}<small>{m.dateBasis}</small></time></div><h2>{m.model}</h2><div className="model-badges"><span>{m.eventType}</span><span className={'access-'+m.availability}>{m.availability}</span></div><p>{m.summary}</p><div className="model-modalities">{m.modalities.map(x=><span key={x}>{x}</span>)}</div><div className="model-card-actions"><button className="model-detail-button" aria-expanded={open===m.id} onClick={()=>setOpen(open===m.id?null:m.id)}>{open===m.id?'收起详情':'版本变化与来源'}<ChevronDown size={14}/></button><button className={'model-compare-button '+(selected.includes(selectionForRelease(m,benchmark.data?.models||[]))?'active':'')} aria-pressed={selected.includes(selectionForRelease(m,benchmark.data?.models||[]))} onClick={()=>toggle(m.id)}>{selected.includes(selectionForRelease(m,benchmark.data?.models||[]))?<Check size={14}/>:<GitCompareArrows size={14}/>}{selected.includes(selectionForRelease(m,benchmark.data?.models||[]))?'已在比较':'加入比较'}</button></div>
 {open===m.id&&<div className="model-expanded">{details[m.id]?<><div className="model-detail-baseline"><span>前代参照</span><strong>{details[m.id].previousModel}</strong></div><section><h3>这次具体变了什么</h3><ul>{details[m.id].changes.map(s=><li key={s}>{s}</li>)}</ul><p>{details[m.id].comparison.capability}</p></section><section className="model-practical"><h3>适合做哪些实际工作</h3><ul>{details[m.id].useCases.map(s=><li key={s}>{s}</li>)}</ul></section><div className="model-access-grid"><section><h3>怎样使用与接入</h3><p>{details[m.id].comparison.access}</p></section><section><h3>费用与部署条件</h3><p>{details[m.id].comparison.cost}</p></section></div><section className="model-limits"><h3>目前的限制</h3><ul>{details[m.id].limits.map(s=><li key={s}>{s}</li>)}</ul></section><div className="model-evidence-note"><strong>这些比较能说明什么</strong><p>{details[m.id].comparison.evidence}</p></div><div className="model-sources">{details[m.id].sources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.title}<ArrowUpRight size={13}/><small>{s.date}</small></a>)}</div><small>最近核实：{details[m.id].checkedAt}</small></>:<p role="status">{detailError||'正在读取详情…'}</p>}</div>}</article>)}</div>
 {!filtered.length&&<div className="empty-state"><h2>{catalog.length?'没有匹配的更新':'模型记录正在准备'}</h2><p>{catalog.length?'试试其他关键词，或切回全部厂商。':'核实后的发布记录会出现在这里。没有收录，不代表没有发布。'}</p></div>}
 {detailError&&<div className="catalog-warning" role="alert">{detailError}<button onClick={()=>setRevision(n=>n+1)}>重试读取</button></div>}
 </>}
 </>}
 </div>;
}
