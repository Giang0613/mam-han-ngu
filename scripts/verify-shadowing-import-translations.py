"""Verify phrase reuse across batches without changing cue order/times or model settings."""
import importlib.util,sys,types
from pathlib import Path
spec=importlib.util.spec_from_file_location('worker',Path(__file__).with_name('shadowing-import-worker.py'))
worker=importlib.util.module_from_spec(spec);spec.loader.exec_module(worker)
calls={'vi':[],'en':[]}
class Processor:
 def __init__(self,**kwargs):pass
 def encode(self,text,**kwargs):return [text]
 def decode(self,tokens):return tokens[0]
class Translator:
 def __init__(self,root,**kwargs):self.language='vi' if 'hsk1-translator' in root else 'en'
 def translate_batch(self,rows,**kwargs):
  assert kwargs['beam_size']==(3 if self.language=='vi' else 2)
  calls[self.language].extend(row[0] for row in rows)
  return [types.SimpleNamespace(hypotheses=[['Xin chào' if row[0] in ['你好','您好'] else 'vi:'+row[0] if self.language=='vi' else 'en:'+row[0]]]) for row in rows]
sys.modules['ctranslate2']=types.SimpleNamespace(Translator=Translator)
sys.modules['sentencepiece']=types.SimpleNamespace(SentencePieceProcessor=Processor)
worker.job=Path('.cache/shadowing-speed-qa').resolve();worker.event=lambda *args,**kwargs:None
texts=['你好']+[f'句子{n}' for n in range(18)]+['您好','你好','句子0']*12
cues=[{'id':str(n),'zh':text,'start':n*2,'end':n*2+1} for n,text in enumerate(texts)]
before=[dict(cue) for cue in cues];worker.meanings(cues)
assert len(calls['vi'])==len(set(texts))
assert len(calls['en'])==len(set(calls['en'])),'Identical Vietnamese meanings must be translated to English once across batches'
assert len(calls['en'])==len(set(texts))-1
for expected,actual in zip(before,cues):
 assert all(actual[key]==value for key,value in expected.items()),'Every original sentence/time must remain in place'
 assert actual['vi'] and actual['en']
assert len({cue['en'] for cue in cues if cue['zh'] in ['你好','您好']})==1
def cancelled():raise worker.ImportFailure('cancelled')
worker.check_cancel=cancelled
try:worker.meanings([{'zh':'你好'}]);raise AssertionError('Cancellation ignored')
except worker.ImportFailure as error:assert str(error)=='cancelled'
print('PASS: Chinese and English duplicate reuse across batch boundaries, all cue IDs/times/order retained, unchanged beam settings and cancellation. Model adapters are deterministic; language accuracy is not scored.')
