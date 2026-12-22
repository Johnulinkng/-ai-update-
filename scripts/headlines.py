"""Dated official announcements. Never follow arbitrary links proposed by a model."""
import datetime as dt
import re
from urllib.parse import urlsplit

def announcements(vendors, day, fetch):
    rules={
        'anthropic':('www.anthropic.com', r'/(?:news/)?[a-z0-9-]*(?:claude-|model-|research-)[a-z0-9-]+'),
        'seed':('seed.bytedance.com', r'/en/blog/[a-zA-Z0-9-]+'),
        'minimax':('www.minimax.io', r'/blog/[a-zA-Z0-9-]+'),
        'deepseek':('api-docs.deepseek.com', r'/news/news\d+/?'),
    }
    seen=set()
    for vendor in vendors:
        if vendor['name'] not in rules:continue
        host,pattern=rules[vendor['name']]
        count=0
        for link in vendor.get('links',[]):
            path=link['href']
            if path in seen or not re.fullmatch(pattern,path) or count>=2:continue
            if re.search(r'cryptanaly|malware|exploit|jailbreak|offensive.cyber|pathogen',path,re.I):continue
            seen.add(path)
            count+=1
            url='https://'+host+path
            try:
                raw=fetch(url)
                match=re.search(r'<time[^>]*datetime="(\d{4}-\d\d-\d\d)|(?:datePublished|article:published_time)".{0,24}?(\d{4}-\d\d-\d\d)',raw,re.I)
                if not match:continue
                date=next(x for x in match.groups() if x)
                if not 0<=(day-dt.date.fromisoformat(date)).days<7:continue
                title=re.search(r'<h1\b[^>]*>(.*?)</h1>',raw,re.S|re.I)
                body=' '.join(re.findall(r'<p\b[^>]*>(.*?)</p>',raw,re.S|re.I))
                if title and len(body)>=250:
                    yield (title[1],url,date,body)
            except Exception as err:
                print(host,type(err).__name__)
