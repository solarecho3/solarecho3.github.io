"""Mirror tracked Arcana films without replacing or deleting remote objects."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

bucket = 'arcana-public'
endpoint = os.environ['R2_ENDPOINT'].strip().rstrip('/')
if not re.fullmatch(r'https://[a-f0-9]{32}\.r2\.cloudflarestorage\.com', endpoint):
    raise SystemExit('R2_ENDPOINT must be the account S3 endpoint without the bucket path')
if not all(os.environ.get(k) for k in ('AWS_ACCESS_KEY_ID','AWS_SECRET_ACCESS_KEY')):
    raise SystemExit('Missing R2 S3 credentials')


def aws(action, *args):
    result = subprocess.check_output([
        'aws', 's3api', action, '--endpoint-url', endpoint, '--bucket', bucket,
        '--output', 'json', *args])
    return json.loads(result or b'{}')


paths = subprocess.check_output(['git', 'ls-files', '-z', 'arcana/plates/*.mp4']).decode().split('\0')
films = [Path(p) for p in paths if p]
if not films or any(not re.fullmatch(r'arcana/plates/[a-f0-9]{18}\.mp4', p.as_posix())
                    or p.is_symlink() or not p.is_file() for p in films):
    raise SystemExit('Unexpected archive film paths')
existing = {x['Key']: x for x in aws('list-objects-v2', '--prefix', 'arcana/plates/').get('Contents', [])}
added = 0
with tempfile.TemporaryDirectory() as directory:
    copy = Path(directory) / 'check.mp4'
    for i, film in enumerate(films, 1):
        key = film.as_posix()
        digest = hashlib.sha256(film.read_bytes()).hexdigest()
        if key not in existing:
            aws('put-object', '--key', key, '--body', str(film), '--if-none-match', '*',
                '--content-type', 'video/mp4', '--cache-control', 'public,max-age=86400',
                '--metadata', 'sha256='+digest)
            added += 1
        response = aws('get-object', '--key', key, str(copy))
        if response.get('ContentType') != 'video/mp4' or hashlib.sha256(copy.read_bytes()).hexdigest() != digest:
            raise SystemExit('Remote content mismatch: '+key)
        print(f'{i}/{len(films)} verified {key}', flush=True)
print(f'{added} uploaded, {len(films)} verified')
