import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
if(process.stdin.isTTY)spawnSync('stty',['-echo'],{stdio:'inherit'});
process.stdout.write('Ready for sync JSON on stdin (input is hidden).\n');
try{
 let input='';for await(const chunk of process.stdin){input+=chunk;if(input.includes('\n'))break;}
 const {origin,token,recordPath}=JSON.parse(input);
 if(!origin||!token||!recordPath)throw new Error('Missing sync input');
 const url=new URL(origin);if(url.protocol!=='https:'||!url.hostname.endsWith('.chatgpt.site'))throw new Error('Invalid Site origin');
 const record=JSON.parse(await readFile(recordPath,'utf8'));
 const body=JSON.stringify(record);const headers={'Content-Type':'application/json','OAI-Sites-Authorization':'Bearer '+token};
 const isReport=record.kind==='research'||record.kind==='monthly';
 const isModel=record.kind==='model-release';
 const isComparison=record.kind==='model-comparison';
 const recordKey=isReport||isModel||isComparison?record.id:record.date;
 if(typeof recordKey!=='string'||!(/^[a-z][a-z0-9-]{2,99}$/.test(recordKey)||/^20\d{2}-\d{2}-\d{2}$/.test(recordKey)))throw new Error('Invalid record key');
 const base=isComparison?'/api/benchmarks/notes':isModel?'/api/models':isReport?'/api/reports':'/api/records';
 const endpoint=new URL(isComparison?base:base+'/'+recordKey,url);
 const put=await fetch(endpoint,{method:'PUT',headers,body,redirect:'error',signal:AbortSignal.timeout(60000)});
 if(!put.ok)throw new Error('Write failed: HTTP '+put.status);
 const result=await put.json();
 const get=await fetch(endpoint,{headers:{'OAI-Sites-Authorization':'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(60000)});
 if(!get.ok)throw new Error('Readback failed: HTTP '+get.status);
 const back=await get.json();const hash=createHash('sha256').update(JSON.stringify(back)).digest('hex');
 if(hash!==result.hash||JSON.stringify(back)!==body)throw new Error('Persisted content mismatch');
 if(!isComparison){
 const list=await fetch(new URL(base,url),{headers:{'OAI-Sites-Authorization':'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(60000)});
 if(!list.ok)throw new Error('Archive readback failed');
 const catalog=await list.json();
 if(!(isModel?catalog.models:isReport?catalog.reports:catalog.records)?.some(item=>(isReport||isModel?item.id:item.date)===recordKey&&(isModel?item.model===record.model:item.title===record.title)))throw new Error('Archive entry missing');
 }
 console.log(JSON.stringify({...result,readbackVerified:true,...(!isComparison?{archiveVerified:true}:{})}));
}catch{console.error('Sync failed; no credentials or request bodies were logged.');process.exitCode=1;}
finally{if(process.stdin.isTTY)spawnSync('stty',['echo'],{stdio:'inherit'});}
