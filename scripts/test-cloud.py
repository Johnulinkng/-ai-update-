import datetime as dt
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import cloud as c

class TestCloud(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        context=patch.multiple(c,CONTENT=Path(tmp.name),TODAY=dt.date(2027,1,1),START=dt.date(2026,12,30))
        context.start()
        self.addCleanup(context.stop)
        for name in ['records','models','reports']:
            (c.CONTENT/name).mkdir()
    def test_missing(self):
        self.assertEqual([str(x) for x in c.missing()],['2027-01-01','2026-12-30','2026-12-31'])
        self.assertEqual(str(c.month_before(c.TODAY)),'2026-12-31')
        self.assertEqual(str(c.daystamp('2026-12-31T16:01:00Z')),'2027-01-01')
        with self.assertRaises(RuntimeError):
            c.monthly(c.month_before(c.TODAY))
    def test_rollup(self):
        feeds=[dict(source='hf-2026-12-31',items=[
            dict(id='2612.12345',publishedAt='2026-12-31T00:00:00Z',title='Agent evaluation'),
            dict(id='2701.00001',publishedAt='2027-01-01T00:00:00Z',title='Future model')])]
        feeds += [dict(source='hf-2026-12-'+str(i),items=[dict(id='')]) for i in [27,28,29,30]]
        pool=c.candidates(dt.date(2026,12,31),feeds,[],'')
        self.assertEqual(len(pool),1)
        self.assertFalse(c.candidates(dt.date(2026,12,31),feeds,[],'arxiv.org/abs/2612.12345'))
        summary={'title':'智能体评测','body':'作者在不同环境中测试智能体执行任务的能力。实验表明同一项任务的运行结果会受到环境设置的影响。','meaning':'可以对照测试。','limit':'未独立验证。'}
        part={k:'对照两个环境的差异。' for k in ['question','thesis','momentum','meaning','limit','watch']}
        c.save(c.CONTENT/'records/2026-12-30.json',{'sections':[]})
        with patch.object(c,'read',side_effect=[feeds,[]]),patch.object(c,'original',return_value='paper'),patch.object(c,'generate',return_value=summary):
            c.daily(dt.date(2026,12,31))
            c.daily(dt.date(2026,12,31))
        with patch.object(c,'generate',return_value=part):
            c.monthly(c.month_before(c.TODAY))
            c.monthly(c.month_before(c.TODAY))
        report=c.read(c.CONTENT/'reports/monthly-2026-12.json')
        self.assertEqual(report['dimensions'][0]['evidence'][0]['url'],pool[0]['url'])
        self.assertEqual(c.missing(),[c.TODAY])
    def test_prioritize_tech_over_cards(self):
        feeds=[
            dict(source='hf-2027-01-01',items=[dict(id='2701.00002',publishedAt='2027-01-01T00:00:00Z',title='Sparse attention architecture for long-context agents')]),
            dict(source='github:langchain-ai/langgraph',items=[dict(tag='v2.0.0',url='https://github.com/langchain-ai/langgraph/releases/tag/v2.0.0',publishedAt='2027-01-01T00:00:00Z',prerelease=False,body='New agent memory harness')]),
        ]
        vendors=[dict(name='hf-acme',url='https://huggingface.co/api/models?author=acme&sort=lastModified',models=[
            dict(id='acme/Model-Preview',createdAt='2027-01-01T00:00:00Z'),
            dict(id='acme/Model-Avatar',createdAt='2027-01-01T00:00:00Z'),
            dict(id='acme/Model-Base',createdAt='2027-01-01T00:00:00Z'),
        ])]
        pool=c.candidates(c.TODAY,feeds,vendors,'')
        self.assertEqual([x['kind'] for x in pool],['paper','code','card'])
        self.assertEqual(pool[2]['title'],'acme/Model-Base')

if __name__=='__main__':
    unittest.main()
