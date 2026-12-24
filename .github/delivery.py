"""Validate public media. Cache HLS on Pages only when R2 lacks CORS."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib,json,os,re,subprocess

player=Path('playback/player.js')
origin=re.search(r"const origin='(https://[a-z0-9.-]+/)'",player.read_text())[1]
manifest=json.loads(Path('.github/streams.json').read_text())
streams={k:h for k,h in manifest.items() if k.startswith('streaming/')}
site='https://solarecho3.github.io'
def fetch(key,*args):
    if not re.fullmatch(r'streaming/[0-9a-f]{20}/v[0-9]+/(?:source\.m3u8|master\.m3u8|r\d+\.m3u8|r\d+-\d+\.ts)',key):
        raise ValueError(key)
    return subprocess.check_output(['curl','-fsS','--retry','5','--max-time','75',*args,origin+key])

def download(key):
    digest=streams[key]
    if not re.fullmatch('[a-f0-9]{64}',digest):raise ValueError(key)
    cached=Path(os.environ['RUNNER_TEMP'])/'film-cache'/digest
    data=cached.read_bytes() if cached.is_file() and not cached.is_symlink() else b''
    if hashlib.sha256(data).hexdigest()!=digest:
        data=fetch(key)
        if hashlib.sha256(data).hexdigest()!=digest:raise ValueError(key)
        cached.parent.mkdir(parents=True,exist_ok=True)
        cached.write_bytes(data)
    dest=Path(key)
    if dest.resolve()!=Path.cwd()/key:raise ValueError(key)
    dest.parent.mkdir(parents=True,exist_ok=True)
    with dest.open('xb') as f:f.write(data)
    return len(data)

def public(key):
    raw=fetch(key,'-H','Origin: '+site,'-D','-','-o',os.devnull).decode()
    return any(line.lower().startswith('access-control-allow-origin:') and line.split(':',1)[1].strip() in (site,'*') for line in raw.splitlines())

if __name__=='__main__':
    tests=[next(k for k in streams if k.endswith(end)) for end in ('source.m3u8','r0.m3u8','.ts')]
    if all(public(k) for k in tests):
        print('HLS directly from R2')
    else:
        print('Using validated same-origin playback copies')
        with ThreadPoolExecutor(6) as pool:
            print(sum(pool.map(download,streams)),'bytes verified')
        js=player.read_text()
        assert 'const streamBase=origin' in js
        player.write_text(js.replace('const streamBase=origin','const streamBase=base'))
