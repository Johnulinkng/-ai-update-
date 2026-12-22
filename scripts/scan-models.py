import concurrent.futures,datetime,json,re,urllib.request,urllib.error,gzip
from pathlib import Path
from html.parser import HTMLParser
class Parser(HTMLParser):
 def __init__(self):super().__init__();self.parts=[];self.links=[];self.skip=0;self.cur=None
 def handle_starttag(self,tag,attrs):
  if tag in ['script','style','nav','footer']:self.skip+=1
  if tag=='a' and not self.skip:self.cur={'title':'','href':dict(attrs).get('href','')}
 def handle_endtag(self,tag):
  if tag in ['script','style','nav','footer'] and self.skip:self.skip-=1
  if tag=='a' and self.cur:self.links.append(self.cur);self.cur=None
 def handle_data(self,data):
  if not self.skip:
   self.parts.append(data)
   if self.cur:self.cur['title']+=data
entries=[
('openai','https://developers.openai.com/api/docs/changelog'),('google-aistudio','https://aistudio.google.com/docs/changelog'),('mini-cn','https://minimax.cn/blog'),('openai-news','https://openai.com/news/'),('openai-research','https://openai.com/news/research/'),
('anthropic','https://www.anthropic.com/news'),('anthropic-cards','https://www.anthropic.com/system-cards'),('anthropic-models','https://www.anthropic.com/news/models'),
('google','https://ai.google.dev/gemini-api/docs/changelog'),('deepmind','https://deepmind.google/blog/'),('deepmind-cards','https://deepmind.google/models/model-cards/'),
('meta','https://ai.meta.com/blog/'),('mistral','https://docs.mistral.ai/resources/changelogs'),
('mistral-fallback','https://docs.mistral.ai/resources/release-notes'),('seed-blog','https://seed.bytedance.com/en/blog'),('safety-hub','https://deploymentsafety.openai.com/'),('mistral-news','https://mistral.ai/news/'),('deepseek','https://api-docs.deepseek.com/updates/'),('deepseek-news','https://www.deepseek.com/en/news/'),
('qwen','https://www.alibabacloud.com/help/en/model-studio/newly-released-models'),('qwen-research','https://qwen.ai/research'),
('kimi','https://www.kimi.ai/blog/'),('zai','https://docs.bigmodel.cn/cn/update/new-releases'),
('minimax','https://www.minimax.io/blog'),('seed','https://seed.bytedance.com/en/'),('seed-models','https://seed.bytedance.com/en/models'),('zai-news','https://z.ai/news'),('hf-meta-muse','https://huggingface.co/api/models?author=meta-muse&sort=lastModified&direction=-1&limit=3&full=true'),('qwen-cn','https://help.aliyun.com/zh/model-studio/newly-released-models')]
entries += [('hf-'+org,'https://huggingface.co/api/models?author='+org+'&sort=lastModified&direction=-1&limit=3&full=true') for org in ['meta-llama','deepseek-ai','Qwen','moonshotai','zai-org','MiniMaxAI','ByteDance-Seed','mistralai']]
def read(x):
 name,url=x;out=dict(name=name,url=url,checkedAt=datetime.datetime.now(datetime.timezone.utc).isoformat())
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'AI-Observatory/1.0'}),timeout=25) as r:
   raw=r.read(6000000);out.update(status=r.status,finalUrl=r.url)
   if raw.startswith(b'\x1f\x8b'):raw=gzip.decompress(raw)
  if name.startswith('hf-'):
   data=json.loads(raw);out['models']=[{k:m.get(k) for k in ['id','createdAt','lastModified','gated','private','tags']} for m in data]
  else:
   parser=Parser();parser.feed(raw.decode('utf8','replace'));text=re.sub(r'\s+',' ',' '.join(parser.parts))
   out['preview']=text[:500];out['links']=[a for a in parser.links if a['href'] and a['title']][:80]
 except Exception as ex:out.update(status=getattr(ex,'code',0),error=type(ex).__name__)
 return out
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:out=list(pool.map(read,entries))
Path('models.json.tmp').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
for o in out:print(json.dumps({k:v for k,v in o.items() if k not in ['links','preview']},ensure_ascii=False))
