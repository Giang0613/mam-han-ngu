"""Network boundary for the private video import worker. No arbitrary fetches."""
import ipaddress,socket,urllib.parse,urllib.request

DOMAINS=('youtube.com','youtube-nocookie.com','googlevideo.com','ytimg.com','youtubei.googleapis.com','bilibili.com','bilivideo.com','bilivideo.cn','hdslb.com','vimeo.com','vimeocdn.com','akamaized.net')
EXTRA_HOST=None
class NetworkBlocked(Exception):pass
def allowed_host(host):
 return bool(host) and (host==EXTRA_HOST or any(host==domain or host.endswith('.'+domain) for domain in DOMAINS))
def check_url(value):
 try:
  url=urllib.parse.urlsplit(value)
  if url.scheme!='https' or url.username or url.password or url.port not in (None,443) or not allowed_host(url.hostname):raise NetworkBlocked()
 except (ValueError,TypeError):raise NetworkBlocked()
 return value
def global_ip(value):
 try:
  address=ipaddress.ip_address(value.split('%')[0]);return address.is_global and not address.is_multicast and not address.is_reserved and not address.is_unspecified
 except ValueError:return False
def install():
 original=socket.getaddrinfo
 def guarded(host,port,*args,**kwargs):
  name=host.decode() if isinstance(host,bytes) else host
  if not allowed_host(name) and not global_ip(name):raise NetworkBlocked()
  addresses=original(host,port,*args,**kwargs)
  if not addresses or any(not global_ip(a[4][0]) for a in addresses):raise NetworkBlocked()
  return addresses # The actual connection consumes these checked addresses, not a second lookup.
 socket.getaddrinfo=guarded
 from yt_dlp.networking._urllib import RedirectHandler
 redirect=RedirectHandler.redirect_request
 def guarded_redirect(self,req,fp,code,msg,headers,newurl):
  check_url(newurl);return redirect(self,req,fp,code,msg,headers,newurl)
 RedirectHandler.redirect_request=guarded_redirect
 # Also protect native caption requests and their redirects.
 native=urllib.request.HTTPRedirectHandler.redirect_request
 def native_redirect(self,req,fp,code,msg,headers,newurl):
  check_url(newurl);return native(self,req,fp,code,msg,headers,newurl)
 urllib.request.HTTPRedirectHandler.redirect_request=native_redirect
