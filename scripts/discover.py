import os, datetime, json, urllib.request, xml.etree.ElementTree as ET
from pathlib import Path
repos=['ggml-org/llama.cpp','vllm-project/vllm','sgl-project/sglang','huggingface/transformers','langchain-ai/langgraph','modelcontextprotocol/typescript-sdk','modelcontextprotocol/python-sdk','google-gemini/gemini-cli']
entries=[('github:'+r,'https://api.github.com/repos/'+r+'/releases?per_page=10','github') for r in repos]+[
 ('latent-ainews','https://latent.space/feeds/news.xml','rss'),('interconnects','https://www.interconnects.ai/feed','rss'),('import-ai','https://importai.substack.com/feed','rss'),
 ('hn','https://hn.algolia.com/api/v1/search_by_date?query=AI&tags=story&hitsPerPage=8&numericFilters=created_at_i%3E' + str(int(datetime.datetime.now(datetime.timezone.utc).timestamp())-604800) + '','hn')]
today=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).date()
entries.extend([('openai-news','https://openai.com/news/rss.xml','rss'),('deepmind','https://deepmind.google/blog/rss.xml','rss')])
entries.append(('arxiv','https://rss.arxiv.org/rss/cs.AI+cs.CL+cs.LG','rss'))
for offset in range(7):
 day=str(today-datetime.timedelta(days=offset))
 entries.append(('hf-'+day,'https://huggingface.co/api/daily_papers?date='+day,'papers'))
def read(e):
 name,url,kind=e; out=dict(source=name,url=url,checkedAt=datetime.datetime.now(datetime.timezone.utc).isoformat())
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'AI-Observatory-Daily/1.0'}),timeout=12) as r:
   raw=r.read(5000000);out.update(status=r.status,remaining=r.headers.get('X-RateLimit-Remaining'))
  if kind=='rss':
   items=ET.fromstring(raw).findall('.//item')
   out['items']=[{k:i.findtext(k) for k in ['title','link','pubDate','description']} for i in items[:100 if name=='arxiv' else 16]]
  else:
   data=json.loads(raw)
   if kind=='papers':
    out['items']=[{k:x['paper'].get(k) for k in ['id','title','publishedAt','summary']} for x in data]
   elif kind=='github':
    out['items']=[dict(title=x['name'],tag=x['tag_name'],publishedAt=x['published_at'],url=x['html_url'],prerelease=x['prerelease'],id=x['id'],body=(x.get('body') or '')[:6000],) for x in data]
   else:out['items']=[{k:x.get(k) for k in ['title','url','created_at','points','objectID']} for x in data['hits']]
 except Exception as ex:out.update(status=getattr(ex,'code',0),error=type(ex).__name__)
 return out
results=[]
blocked=False
for entry in entries:
 if blocked and entry[2]=='github':continue
 result=read(entry)
 results.append(result)
 if entry[2]=='github' and (result.get('remaining')=='0' or result['status'] in (403,429)):blocked=True
 print(entry[0], result['status'],len(result.get('items',[])))
Path('discovery.json.tmp').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
