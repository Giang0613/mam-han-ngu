"""Signal-level regression checks; no network, model generation or microphone."""
import importlib.util
import asyncio
import os
from pathlib import Path
import tempfile

import numpy as np

with tempfile.TemporaryDirectory(prefix='mandarin-waveform-test-') as directory:
    os.environ['SUPERWEB_AUDIO_ROOT']=directory
    spec=importlib.util.spec_from_file_location('mandarin_worker',Path(__file__).with_name('mandarin-neural-worker.py'))
    worker=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(worker)
    sample_rate=24000
    # A quiet consonant-like onset and final surround the louder vowel. A
    # relative-energy trim must not discard either end of the authored signal.
    time=np.arange(sample_rate)/sample_rate
    voice=(.15*np.sin(2*np.pi*220*time)).astype(np.float32)
    voice[:4800]*=.001
    voice[-4800:]*=.001
    original=voice.copy()
    result,rate=worker.prepare_waveform(voice,sample_rate)
    assert rate==sample_rate
    start=round(sample_rate*.12)
    assert len(result)==len(original)+start+round(sample_rate*.18)
    assert np.count_nonzero(result[:start])==0
    assert np.count_nonzero(result[-round(sample_rate*.18):])==0
    assert np.count_nonzero(result[start:start+4800])>4000
    assert np.count_nonzero(result[start+len(original)-4800:start+len(original)])>4000
    assert np.max(abs(result))<=.881
    assert np.all(np.isfinite(result))
    for invalid in [np.zeros(2400,dtype=np.float32),np.array([np.nan],dtype=np.float32)]:
        try:
            worker.prepare_waveform(invalid,sample_rate)
            raise AssertionError('Silent/non-finite audio was accepted')
        except ValueError:
            pass
    attempts=[]
    async def transient(text,reading,rate):
        attempts.append(text)
        if len(attempts)==1:
            raise worker.NoAudioReceived('fixture empty stream')
        return result,sample_rate
    async def no_delay(_seconds):
        pass
    worker.render=transient
    worker.asyncio.sleep=no_delay
    actual,rate=asyncio.run(worker.synthesize('包','bao1',1))
    assert len(attempts)==2 and actual is result and rate==sample_rate
    async def failed(text,reading,rate):
        attempts.append(text)
        raise ValueError('fixture non-transient error')
    worker.render=failed
    attempts.clear()
    try:
        asyncio.run(worker.synthesize('包','bao1',1))
        raise AssertionError('Non-transient error was ignored')
    except ValueError:
        assert len(attempts)==1

print('PASS: quiet onsets/finals retained, complete waveform length, output guard silence, headroom, and invalid/silent rejection. No acoustic pronunciation claim.')
