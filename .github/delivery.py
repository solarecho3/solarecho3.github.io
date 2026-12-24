"""Only content-addressed, reviewed media can be transferred to the Pages build."""
import sys,os,hashlib,re,json,zipfile,threading
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import boto3
from botocore.config import Config

bucket='arcana-public'
endpoint=os.environ['R2_ENDPOINT'].strip().rstrip('/')
if not re.fullmatch(r'https://[a-f0-9]{32}\.r2\.cloudflarestorage\.com',endpoint):
    raise SystemExit('Bad R2 endpoint')
client=boto3.client('s3',endpoint_url=endpoint,region_name='auto',config=Config(
    max_pool_connections=16,request_checksum_calculation='when_required',
    response_checksum_validation='when_required',retries={'mode':'standard','max_attempts':6}))
publish=sys.argv[1]=='publish'
if publish:
    bundle=zipfile.ZipFile(sys.argv[2])
    manifest=json.loads(bundle.read('inventory.json'))
else:
    manifest=json.loads(Path('.github/streams.json').read_text())
types={'.ts':'video/mp2t','.m3u8':'application/vnd.apple.mpegurl','.mp4':'video/mp4'}
def check(data,digest):
    if hashlib.sha256(data).hexdigest()!=digest:raise ValueError('Content mismatch')
    return data

def transfer(key):
    if not re.fullmatch(r'streaming/[0-9a-f]{20}/v[0-9]+/(?:master\.m3u8|r\d+\.m3u8|r\d+-\d+\.ts)|media/[a-z0-9-]+\.mp4|arcana/plates/[0-9a-f]{18}\.mp4',key):
        raise ValueError(key)
    digest=manifest[key]
    params=dict(Bucket=bucket,Key=key)
    target=Path(key)
    if publish:
        if key in bundle.NameToInfo:
            data=check(bundle.read(key),digest)
            try:
                client.put_object(**params,Body=data,IfNoneMatch='*',ContentType=types[target.suffix],
                                  CacheControl='public,max-age=31536000,immutable',Metadata={'sha256':digest})
            except client.exceptions.ClientError as e:
                if e.response['ResponseMetadata']['HTTPStatusCode']!=412:raise
    elif not key.startswith('streaming/'):
        return 0
    result=client.get_object(**params)
    data=check(result['Body'].read(),digest)
    if not publish:
        if target.resolve()!=Path.cwd()/key:raise ValueError(key)
        target.parent.mkdir(parents=True,exist_ok=True)
        with target.open('xb') as output:output.write(data)
    return len(data)

if not manifest:raise ValueError('Empty inventory')
with ThreadPoolExecutor(max_workers=12) as pool:
    sizes=list(pool.map(transfer,sorted(manifest,key=lambda k:k.endswith('.m3u8'))))
print(sum(bool(n) for n in sizes),'objects verified,',sum(sizes),'bytes')
