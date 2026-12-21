import sys,importlib.util,socket
import urllib.request
from pathlib import Path
tools=Path('.cache/shadowing-tools').resolve();sys.path.insert(0,str(tools))
spec=importlib.util.spec_from_file_location('network',Path(__file__).with_name('shadowing-import-network.py'));network=importlib.util.module_from_spec(spec);spec.loader.exec_module(network)
for value in ['https://www.youtube.com/watch?v=test','https://rr1.googlevideo.com/file','https://api.bilibili.com/x','https://vod.vimeocdn.com/file']:assert network.check_url(value)==value
for value in ['http://www.youtube.com','https://youtube.com:444/','https://youtube.com.evil.example/','https://user:pass@youtube.com/','file:///etc/passwd','https://127.0.0.1/','https://169.254.169.254/','https://[::1]/']:
 try:network.check_url(value);raise AssertionError(value)
 except network.NetworkBlocked:pass
for value in ['127.0.0.1','10.0.0.1','172.16.0.2','192.168.0.1','169.254.169.254','0.0.0.0','224.0.0.1','::1','fe80::1','::ffff:127.0.0.1']:assert not network.global_ip(value),value
# Simulate DNS rebinding: the exact address list returned to the real transport is checked.
original=socket.getaddrinfo
socket.getaddrinfo=lambda *args,**kwargs:[(socket.AF_INET,socket.SOCK_STREAM,6,'',('127.0.0.1',443))]
network.install()
try:socket.getaddrinfo('www.youtube.com',443);raise AssertionError('private DNS address accepted')
except network.NetworkBlocked:pass
network.EXTRA_HOST='media.example.org'
assert network.check_url('https://media.example.org/clip.mp4')
try:network.check_url('https://other.example.org/clip.mp4');raise AssertionError('extra host permits unrelated hosts')
except network.NetworkBlocked:pass
try:socket.getaddrinfo('media.example.org',443);raise AssertionError('private direct-file DNS address accepted')
except network.NetworkBlocked:pass
for handler in [urllib.request.HTTPRedirectHandler()]:
 try:handler.redirect_request(urllib.request.Request('https://media.example.org/clip.mp4'),None,302,'Found',{},'http://169.254.169.254/');raise AssertionError('unsafe redirect accepted')
 except network.NetworkBlocked:pass
print('PASS: provider/CDN allowlist, HTTPS-only, redirect URL boundary, private/multicast/mapped-IP blocking and actual-resolution DNS rebinding rejection.')
