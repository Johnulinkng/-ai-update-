import type {BenchmarkMetric,BenchmarkModel,MetricId} from './benchmark-types';
export const LIVEBENCH_SITE='https://livebench.ai/';
export const SWEBENCH_SITE='https://www.swebench.com/';
export const SWEBENCH_DATA='https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json';
export const benchmarkMetrics:BenchmarkMetric[]=[
 {id:'coding',label:'Coding',description:'LiveBench 2.0 的 coding 分类，在固定 monorepo 中修复真实 PR 问题；产生回归会记零。它与 SWE-bench Verified 使用不同任务和规则。',benchmark:'LiveBench 2.0 · Coding',providerId:'livebench',higherIsBetter:true},
 {id:'agentic',label:'Agentic',description:'LiveBench 2.0 的 long_agentic 分类，考察长程智能体任务。与 Terminal-Bench 是不同评测。',benchmark:'LiveBench 2.0 · Long Agentic',providerId:'livebench',higherIsBetter:true},
 {id:'reasoning',label:'Reasoning',description:'LiveBench 2.0 的 reasoning 分类，包括短逻辑、空间关系与心智推理题；不能据此推断所有真实任务。',benchmark:'LiveBench 2.0 · Reasoning',providerId:'livebench',higherIsBetter:true},
 {id:'swe',label:'SWE Verified',description:'SWE-bench Verified 的 resolved 百分比。每行保留 Agent、模型、思考配置和提交日期，不合并为基础模型成绩。',benchmark:'SWE-bench Verified',providerId:'swebench',higherIsBetter:true},
 {id:'overall',label:'Overall',description:'按 LiveBench 2.0 官方 categories.json 的权重还原综合分：Long Agentic 权重2，Coding和Design各1.5，其余各1。由本站读取原始分数后计算，不混入 SWE。',benchmark:'LiveBench 2.0 · Overall（官方权重还原）',providerId:'livebench',higherIsBetter:true},
 {id:'research',label:'研究任务',description:'LiveBench 2.0 的 research 分类，按评分细则评价开放式研究报告，不代表已完成或验证科学发现。',benchmark:'LiveBench 2.0 · Research',providerId:'livebench',higherIsBetter:true},
 {id:'data-analysis',label:'数据分析',description:'LiveBench 2.0 的 data_analysis 分类，使用小表格和短分析题；不能泛化为所有企业数据分析任务。',benchmark:'LiveBench 2.0 · Data Analysis',providerId:'livebench',higherIsBetter:true}
];
export function parseCSV(input:string):string[][]{const rows:string[][]=[];let row:string[]=[],cell='',quoted=false;for(let i=0;i<input.length;i++){const c=input[i];if(c==='"'){if(quoted&&input[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&input[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';}else cell+=c;}if(quoted)throw Error('Malformed CSV');row.push(cell);if(row.some(x=>x.trim()))rows.push(row);return rows;}
function number(v:unknown){if(typeof v!=='number'&&typeof v!=='string')return undefined;if(typeof v==='string'&&!v.trim())return undefined;const n=Number(v);return Number.isFinite(n)&&n>=0&&n<=100?n:undefined;}
export function parseLiveBench(csv:string,release:string,dataUrl:string,categories:any):BenchmarkModel[]{
 const rows=parseCSV(csv);const headers=rows.shift()?.map(x=>x.trim().replace(/^\uFEFF/,''))||[];const fields=['long_agentic','reasoning','coding','browser','data_analysis','research','design'];if(!headers.includes('model')||!fields.every(k=>headers.includes(k)))throw Error('LiveBench schema changed');
 const categoryNames:Record<string,string>={long_agentic:'Long Agentic',reasoning:'Reasoning',coding:'Coding',browser:'Browser',data_analysis:'Data Analysis',research:'Research',design:'Design'};
 if(!categories||typeof categories._overall_weights!=='object'||!fields.every(k=>Array.isArray(categories[categoryNames[k]])&&categories[categoryNames[k]].length===1&&categories[categoryNames[k]][0]===k))throw Error('LiveBench category schema changed');
 const weights=Object.fromEntries(fields.map(k=>[k,categories._overall_weights[categoryNames[k]]??1]));if(Object.values(weights).some(w=>typeof w!=='number'||!Number.isFinite(w)||w<=0||w>100))throw Error('Invalid official weights');
 const weightTotal=Object.values(weights).reduce((a,b)=>a+b,0);const weightText=fields.map(k=>categoryNames[k]+' × '+weights[k]).join('；');
 const col=(r:string[],key:string)=>r[headers.indexOf(key)];const seen=new Set<string>();const models:BenchmarkModel[]=[];
 for(const r of rows){const name=col(r,'model')?.trim();if(!name||name.length>250||seen.has(name))continue;seen.add(name);const values=Object.fromEntries(fields.map(k=>[k,number(col(r,k))]));const scores:BenchmarkModel['scores']={};const mapping:Partial<Record<MetricId,string>>={coding:'coding',agentic:'long_agentic',reasoning:'reasoning',research:'research','data-analysis':'data_analysis'};
  for(const [metric,key] of Object.entries(mapping)){const value=values[key!];if(value===undefined)continue;scores[metric as MetricId]={value,unit:'%',benchmark:benchmarkMetrics.find(m=>m.id===metric)!.benchmark,version:release,sourceUrl:LIVEBENCH_SITE,dataUrl,reportedModel:name,configuration:'官方 CSV 中的该型号条目；具体运行设置请查原榜。未推定思考预算或额外工具配置。',providerId:'livebench',note:'分类成绩来自官方公开 CSV，本站未复测；数据版本日期不是该模型的发布日期。'};}
  if(fields.every(k=>values[k]!==undefined)){scores.overall={value:Math.round(fields.reduce((s,k)=>s+values[k]!*weights[k],0)/weightTotal*100)/100,unit:'%',benchmark:'LiveBench 2.0 · Overall（官方权重还原）',version:release,sourceUrl:LIVEBENCH_SITE,dataUrl,reportedModel:name,configuration:weightText+'；总权重 '+weightTotal+'。',providerId:'livebench',note:'CSV没有直接存总分；本站按同目录 categories.json 的官方权重计算，保留两位小数。七类任一缺失时本站保守不计算。'};}
  if(Object.keys(scores).length)models.push({id:'livebench:'+name,name,kind:'model',scores});
 }if(!models.length)throw Error('No valid LiveBench rows');return models;
}
export function parseSWEBench(raw:any,dataUrl=SWEBENCH_DATA):{models:BenchmarkModel[];dataDate:string}{
 const board=raw?.leaderboards?.find((b:any)=>b?.name==='Verified');if(!Array.isArray(board?.results))throw Error('SWE schema changed');const models:BenchmarkModel[]=[];const seen=new Set<string>();let dataDate='';
 for(const r of board.results){const value=number(r.resolved);if(value===undefined||typeof r.name!=='string'||typeof r.folder!=='string'||seen.has(r.folder))continue;seen.add(r.folder);const date=typeof r.date==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(r.date)?r.date:undefined;if(date&&date>dataDate)dataDate=date;
  const config=[r.agent&&'Agent：'+r.agent,r.model_display&&'模型：'+r.model_display,r.reasoning_effort&&'思考档：'+r.reasoning_effort,...(Array.isArray(r.tags)?r.tags.filter((t:unknown)=>typeof t==='string'):[])].filter(Boolean).join('；')||'原榜未提供完整配置';
  models.push({id:'swebench:'+r.folder,name:r.name,vendor:typeof r.agent_org==='string'?r.agent_org:undefined,kind:'agent',scores:{swe:{value,unit:'%',benchmark:'SWE-bench Verified',version:'Verified · 500 tasks',sourceUrl:SWEBENCH_SITE,dataUrl,reportedModel:typeof r.model_display==='string'?r.model_display:r.name,configuration:config,evaluatedAt:date,providerId:'swebench',note:'官方榜收录的提交成绩，本站未复测；Verified 指任务子集，不代表每条提交均独立复现。'+(typeof r.warning==='string'?' 原榜提示：'+r.warning:'')}}});
 }if(!models.length)throw Error('No valid SWE rows');return {models,dataDate};
}
