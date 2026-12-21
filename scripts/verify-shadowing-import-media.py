"""Real demuxer boundary regression; no provider downloads or learner writes."""
import importlib.util,json,subprocess,tempfile
from pathlib import Path
spec=importlib.util.spec_from_file_location('worker',Path(__file__).with_name('shadowing-import-worker.py'))
worker=importlib.util.module_from_spec(spec);spec.loader.exec_module(worker)
weather=json.loads(Path('src/lib/shadowing/weather.json').read_text(encoding='utf-8'))
assert 39<worker.probe_media(Path('public'+weather['video']).resolve())<42
qa=Path('.cache/shadowing-import-qa').resolve();qa.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix='demux-',dir=qa) as directory:
 disguised=Path(directory)/'untrusted.mp4'
 # HLS must be rejected at format detection, before any child URL is opened.
 disguised.write_text('#EXTM3U\n#EXT-X-TARGETDURATION:5\n#EXTINF:5,\nhttps://127.0.0.1/private.ts\n#EXT-X-ENDLIST\n',encoding='utf-8')
 try:worker.probe_media(disguised);raise AssertionError('Playlist accepted as a direct video')
 except subprocess.CalledProcessError:pass
print('PASS: actual MP4 duration/audio/video probe, disguised HLS rejected by the demuxer allowlist; no network provider or learner data used.')
