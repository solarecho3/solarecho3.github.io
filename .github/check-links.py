"""Check HTML links and each published file's Archive destination."""
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit,parse_qs,unquote
from pathlib import Path
import subprocess,json,re
files=set(subprocess.check_output(['git','ls-files','-z']).decode().split('\0'))
media=json.loads(Path('hashes.json').read_text())['media']
origin='https://solarecho3.github.io/'
external=set()
errors=set()
count=0
class Links(HTMLParser):
 def handle_starttag(self,tag,attrs):
  global count
  a=dict(attrs)
  for k in ['href','src','poster']:
   if not a.get(k):continue
   target=urlsplit(urljoin(origin+file,a[k]))
   if target.scheme not in ('https','http'):continue
   if target.hostname!='solarecho3.github.io':
    if tag=='a':external.add(target.geturl())
    continue
   count+=1
   key=unquote(target.path.lstrip('/'))
   if not key or key.endswith('/'):key+='index.html'
   if key not in files:errors.add((file,key))
   if tag=='a' and 'download' not in a and re.search(r'\.(png|jpg|webp|svg|mp4)$',key,re.I):errors.add((file,'Raw media '+key))
   if 'asset' in parse_qs(target.query) and parse_qs(target.query)['asset'][0] not in media:errors.add((file,a[k]))
for file in sorted(files):
 if file.endswith('.html'):Links().feed(Path(file).read_text('utf8'))
for key,data in media.items():
 u=urlsplit(data['viewer'])
 assert u.path=='arcana/index.html' and parse_qs(u.query)['asset']==[key]
 assert re.fullmatch('[a-f0-9]{64}',data['sha256'])
 assert key in files or key.endswith('.mp4')
print(count,'local references,',len(external),'outbound links,',len(media),'media homes')
for e in sorted(errors):print(e)
assert not errors
