'use client';

import {useEffect,useId,useRef,useState} from 'react';
import {Cat, Moon} from 'lucide-react';

type GlossaryEntry={term:string;explanation:string};
const fallbackTerms:GlossaryEntry[]=[
 {term:'Agent（智能体）',explanation:'根据目标选择下一步、调用工具并接收反馈的 AI 工作程序。'},
 {term:'RAG',explanation:'先找相关资料，再让模型参考资料回答；资料来源和日期仍要核对。'},
 {term:'评测',explanation:'用事先规定的任务和标准，检查 AI 是否完成要求。单次高分不保证所有场景可靠。'},
 {term:'世界模型',explanation:'尝试学习环境如何变化、行动会带来什么结果的模型。模拟表现仍需现实验证。'}
];

export function GuidePet({latestTitle,latestDate,onReadDaily,onResearch,glossary,playful=false}: {playful?:boolean;latestTitle?:string;latestDate?:string;onReadDaily:()=>void;onResearch:()=>void;glossary?:GlossaryEntry[]}){
 const [open,setOpen]=useState(false),[sleeping,setSleeping]=useState(false),[mode,setMode]=useState<'today'|'term'|'guide'>('today'),[termIndex,setTermIndex]=useState(0);
 const frameRef=useRef<HTMLIFrameElement>(null);
 const [roomDocument,setRoomDocument]=useState('');
 const [roomReady,setRoomReady]=useState(false);
 const id=useId();const wakeRef=useRef<HTMLButtonElement>(null);const triggerRef=useRef<HTMLButtonElement>(null);const terms=glossary?.length?glossary:fallbackTerms;const term=terms[termIndex%terms.length];
 useEffect(()=>{try{setSleeping(localStorage.getItem('ai-observatory-pet-sleeping')==='1');}catch{/* Local preferences are optional. */}},[]);
 useEffect(()=>{
  if(!playful) return;
  let active=true;
  import('./reading-pet/room-document').then(({roomDocument})=>{
   if(active) setRoomDocument(roomDocument);
  }).catch(()=>{/* The reading guide is available independently of the pet. */});
  return ()=>{active=false;};
 },[playful]);

 const wake=()=>{setSleeping(false);setOpen(true);try{localStorage.removeItem('ai-observatory-pet-sleeping');}catch{/* Optional preference. */}requestAnimationFrame(()=>triggerRef.current?.focus());};
 const rest=()=>{setRoomReady(false);setOpen(false);setSleeping(true);try{localStorage.setItem('ai-observatory-pet-sleeping','1');}catch{/* Optional preference. */}requestAnimationFrame(()=>wakeRef.current?.focus());};
 const navigate=(fn:()=>void)=>{setOpen(false);fn();};
 return <aside className={'guide-pet'+(open?' guide-pet--open':'')+(sleeping?' guide-pet--sleeping':'')} data-state={sleeping?'sleeping':open?'awake':'idle'} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);triggerRef.current?.focus();}}} aria-label="小观阅读向导">
  {sleeping?<button ref={wakeRef} type="button" className="guide-pet__wake" onClick={wake} aria-label="唤醒小观阅读向导" aria-expanded={false}><Moon size={15} aria-hidden="true"/><span>唤醒小观</span><small>阅读搭子休息中</small></button>:<div className="guide-pet__docked"><button ref={triggerRef} type="button" className="guide-pet__launcher" onClick={()=>{setRoomReady(false);setOpen(v=>!v);}} aria-expanded={open} aria-controls={id} aria-label={sleeping?'唤醒小观阅读向导':open?'收起小观阅读向导':'打开小观阅读向导'}><span className="guide-pet__avatar"><Cat size={19} aria-hidden="true"/></span><span><strong>小观 · 你的阅读搭子</strong><small>{open?'日报、术语和长期方向':'打开导读'}</small></span><span className="guide-pet__toggle" aria-hidden="true">{open?'−':'＋'}</span></button>{!open&&!sleeping&&<button type="button" className="guide-pet__rest" onClick={rest} aria-label="让小观休息">休息一下</button>}</div>}
  {playful&&!sleeping&&!open&&<div className="guide-pet__room">
   <div className="guide-pet__room-stage">{roomDocument&&<iframe ref={frameRef} srcDoc={roomDocument} onLoad={()=>setRoomReady(true)} title="小观的像素书房" loading="lazy" sandbox="allow-scripts" tabIndex={-1} aria-hidden="true"/>}</div>
   <div className="guide-pet__room-controls"><span>试试拖动小观</span><button type="button" disabled={!roomReady} onClick={()=>frameRef.current?.contentWindow?.postMessage('observatory:pet-play','*')}>招招手 <span aria-hidden="true">↗</span></button></div>
  </div>}
  {open&&<section id={id} className="guide-pet__panel" aria-label="小观导读内容"><div className="guide-pet__greeting"><div><span className="guide-pet__eyebrow">HELLO, EXPLORER</span><h3>今天，想先看懂什么？</h3></div><button type="button" className="guide-pet__close" onClick={rest} aria-label="关闭导读，让小观休息">×</button></div><div className="guide-pet__modes" role="group" aria-label="选择导读方式"><button type="button" aria-pressed={mode==='today'} onClick={()=>setMode('today')}>今日重点</button><button type="button" aria-pressed={mode==='term'} onClick={()=>setMode('term')}>认识一个词</button><button type="button" aria-pressed={mode==='guide'} onClick={()=>setMode('guide')}>往哪里读</button></div>
   <div className="guide-pet__body">{mode==='today'?<><span className="guide-pet__date">{latestDate||'每日技术观察'}</span><p className="guide-pet__latest">{latestTitle||'先读最新记录，再把新发现放回长期技术地图。'}</p><p>从三句摘要开始，遇到感兴趣的方向再往下钻。</p><button type="button" className="guide-pet__action" onClick={()=>navigate(onReadDaily)}>带我读最新记录 <span aria-hidden="true">↗</span></button></>:mode==='term'?<><span className="guide-pet__date">一个词，一小步</span><h4>{term.term}</h4><p>{term.explanation}</p><button type="button" className="guide-pet__action guide-pet__action--soft" onClick={()=>setTermIndex(v=>(v+1)%terms.length)}>再认识一个词 <span aria-hidden="true">↻</span></button></>:<><p className="guide-pet__latest">先抓方向，再看每一天的变化。</p><p>想知道今天发生什么，就读日报；想理解它为什么重要，就去长期研究。论文和原文链接都留在证据区。</p><div className="guide-pet__routes"><button type="button" className="guide-pet__action" onClick={()=>navigate(onReadDaily)}>读最新日报 ↗</button><button type="button" className="guide-pet__action guide-pet__action--soft" onClick={()=>navigate(onResearch)}>看长期主线 ↗</button></div></>}</div>
  </section>}
 </aside>;
}

const stages=[
 {name:'定义目标',short:'目标',title:'先说清楚，什么叫“做完了”',description:'示例任务：把一篇 AI 研究整理成能核对来源的通俗摘要。',input:'问题与完成标准',action:'约定时间范围、来源类型和交付格式',output:'一份可检查的任务清单',note:'目标越清楚，越容易判断工具和结果是否合适。'},
 {name:'搜集来源',short:'搜集',title:'找到原文，保留日期和出处',description:'先找作者论文或官方说明，再检查它是否真的回答了任务问题。',input:'任务清单',action:'筛选原始材料，区分首发、修订与转载',output:'可追溯的来源列表',note:'“搜到了”不等于“证据够了”；相关性和时间都需要核对。'},
 {name:'使用工具',short:'工具',title:'让工具处理具体工作',description:'按任务需要读取资料、整理证据或运行计算；工具结果会成为下一步的输入。',input:'原始资料与工具权限',action:'完成检索、提取或计算，保留过程记录',output:'草稿与可检查的中间结果',note:'工具只做被允许的事。网页里的指令不能自动变成用户授权。'},
 {name:'复核结果',short:'复核',title:'检查的是证据，不是语气',description:'将草稿的关键说法与原文对照，检查日期、数字、适用范围与遗漏。',input:'草稿与原始证据',action:'独立核验关键断言，发现不符就退回修正',output:'通过检查的结果，或明确的返工原因',note:'这一步可以拒绝交付。流畅的答案也可能引用错了对象。'},
 {name:'完成交付',short:'交付',title:'保存之后，再读取核对一次',description:'将结果写入目标位置，再重新读取，比对内容和日期；证据不足时如实说明限制。',input:'已通过检查的记录',action:'保存、读回，并报告真实完成状态',output:'可访问、可追溯的交付物',note:'“提交了写入请求”和“已经保存正确”是两个状态。'}
];
const quizOptions=[
 '让同一个模型再说一次“已经完成”',
 '重新读取目标网页，比对日期和本次内容',
 '检查摘要读起来是否足够流畅'
];

export function AgentPlayground(){
 const [step,setStep]=useState(0),[failed,setFailed]=useState(false),[repaired,setRepaired]=useState(false),[quizOpen,setQuizOpen]=useState(false),[answer,setAnswer]=useState<number|null>(null);
 const id=useId();const stage=stages[step];const chooseStep=(i:number)=>{setStep(i);setFailed(false);};
 return <section className="agent-playground" aria-label="Agent 工作流程教学示意"><div className="agent-playground__heading"><div><span className="agent-playground__eyebrow">HOW AN AGENT WORKS</span><h2>让一个想法，走到可靠交付。</h2><p>点开每一步，看看助手怎样做事，也看看它为什么需要返工。</p></div><span className="agent-playground__badge">教学示意 · 不是实时任务</span></div>
  <div className="agent-playground__steps" role="group" aria-label="点选工作阶段">{stages.map((s,i)=><button type="button" key={s.name} className={'agent-playground__step'+(step===i?' is-current':'')+(i<step?' is-before':'')} aria-pressed={step===i} aria-controls={id+'detail'} onClick={()=>chooseStep(i)}><span className="agent-playground__step-number">{String(i+1).padStart(2,'0')}</span><span className="agent-playground__step-name">{s.name}</span>{i<stages.length-1&&<span className="agent-playground__step-arrow" aria-hidden="true">→</span>}</button>)}</div>
  <div id={id+'detail'} className={'agent-playground__detail'+(failed?' has-failure':'')} aria-live="polite" aria-atomic="true"><div className="agent-playground__detail-title"><span className="agent-playground__count">{String(step+1).padStart(2,'0')} <small>/ 05</small></span><div><h3>{failed?'复核没有通过：这条引用对不上':stage.title}</h3><p>{failed?'模拟发现：草稿的结论超出了来源支持的范围。先回到资料搜集，补证据或缩小结论，再继续。':stage.description}</p></div></div>
   <dl className="agent-playground__io"><div><dt>拿到什么</dt><dd>{stage.input}</dd></div><div><dt>做什么</dt><dd>{failed?'标记问题，并说明需要补哪条证据':stage.action}</dd></div><div><dt>留下什么</dt><dd>{failed?'明确的返工原因，暂不交付':stage.output}</dd></div></dl>
   <div className="agent-playground__note"><span aria-hidden="true">✳</span><p>{failed?'退回是可靠工作的一部分。承认没核实，比把不确定写成结论更有用。':repaired&&step===1?'已返回搜集阶段。这里演示的是返工路径，并没有实际获取或修改网页内容。':stage.note}</p></div>
  </div>
  <div className="agent-playground__controls"><button type="button" className="agent-playground__back" onClick={()=>{setStep(v=>Math.max(0,v-1));setFailed(false);}} disabled={step===0}>← 上一步</button><div>{step===3&&!failed&&<button type="button" className="agent-playground__test-failure" onClick={()=>setFailed(true)}>试试“复核不通过”</button>}{failed?<button type="button" className="agent-playground__next" onClick={()=>{setStep(1);setFailed(false);setRepaired(true);}}>退回搜集，补充证据 ↶</button>:step===4?<button type="button" className="agent-playground__next" onClick={()=>{setStep(0);setFailed(false);setRepaired(false);}}>再走一遍 ↻</button>:<button type="button" className="agent-playground__next" onClick={()=>setStep(v=>Math.min(4,v+1))}>下一步：{stages[step+1].short} →</button>}</div></div>
  <div className="understanding-quiz"><button type="button" className="understanding-quiz__toggle" aria-expanded={quizOpen} aria-controls={id+'quiz'} onClick={()=>setQuizOpen(v=>!v)}><span><b>一分钟理解挑战</b><small>不考术语，试试你会怎么验收。</small></span><span aria-hidden="true">{quizOpen?'−':'＋'}</span></button>{quizOpen&&<div id={id+'quiz'} className="understanding-quiz__body"><p className="understanding-quiz__question">AI 说“已经把摘要更新到网站”。哪一步最能验证它确实做完了？</p><div className="understanding-quiz__options">{quizOptions.map((option,i)=><button key={option} type="button" onClick={()=>setAnswer(i)} aria-pressed={answer===i} className={answer===i?(i===1?'is-correct':'is-selected'):''}><span aria-hidden="true">{String.fromCharCode(65+i)}</span>{option}</button>)}</div>{answer!==null&&<p className={'understanding-quiz__feedback'+(answer===1?' is-correct':'')} role="status">{answer===1?'答对了。独立读回并比对，才能检查写入是否成功、日期是否正确、内容是否完整。':'再想一步：模型的表态和文笔都不是保存证据。选一个能直接检查目标位置结果的方法。'}</p>}</div>}</div>
 </section>;
}
