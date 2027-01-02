"""Produce a reproducible fingerprint for each drawing and each download."""
from pathlib import Path
import json, re, hashlib, subprocess, sys
import media_metadata as mm

def sha(b):
    return hashlib.sha256(b).hexdigest()

def encoded(raw, ext):
    # Identify the input, since a file cannot contain its own final checksum.
    old,packet=mm.FIELD,mm.XMP
    try:
        mm.FIELD=old.replace(b'</rdf:Description>',b'<dc:identifier>sha256:'+sha(raw).encode()+b'</dc:identifier></rdf:Description>')
        mm.XMP=packet.replace(old,mm.FIELD)
        return mm.tag(raw,ext)
    finally:
        mm.FIELD,mm.XMP=old,packet

def build(deploy=False):
    files=subprocess.check_output(['git','ls-files','-z']).decode().split('\0')
    downloads={}
    inputs={}
    for p in mm.assets():
        raw=p.read_bytes()
        if p.suffix=='.svg':raw=raw.replace(b'\r\n',b'\n')
        data=encoded(raw,p.suffix)
        if deploy:p.write_bytes(data)
        downloads[p.as_posix()]=sha(data)
        inputs[p.as_posix()]=sha(raw)
    streams=json.loads(Path('.github/streams.json').read_text())
    for path,h in streams.items():
        if path.endswith('.mp4') and path.startswith(('media/','arcana/')):
            downloads[path]=streams['signed79/'+h[:20]+'.mp4']
            inputs[path]=h
    def code(path):
        # The compressed M16 field is binary. Its CRLF pairs are data.
        if path == 'model/real/i/eagle.bin':
            return Path(path).read_bytes()
        return Path(path).read_bytes().replace(b'\r\n',b'\n')
    registry=code('arcana.js').decode()
    modules=dict(re.findall(r"(\d+):\['([ivx]+|parallax)',",code('model/real/drawings.js').decode()))
    # Bind each edition to its exact Guide face as well as the live drawing.
    import posixpath
    def js_data(path,name):
        return json.JSONDecoder().raw_decode(code(path).decode().split('const '+name+'=',1)[1])[0]
    cards=js_data('arcana/briefs.js','bios')
    art=js_data('arcana/deck-cards.js','deckArt')
    drawings={}
    for number,row in re.findall(r'^    (\d+): (\["model/.*?\])',registry,re.M):
        parts={'arcana.js','contact.js','anatomy.js','sky.js','ideologies/three.min.js'}
        parts.update(f.split('?')[0] for f in json.loads(row))
        if number in modules:
            folder='model/real/'+modules[number]+'/'
            parts.update(f for f in files if f.startswith(folder) and not f.endswith('.txt'))
            assert folder+modules[number]+'.js' in parts
        face=posixpath.normpath('arcana/'+art[cards[int(number)][0]][0])
        assert face in inputs,face
        parts.add(face)
        # Stable UTF-8 lines like sha256sum, ordered by relative path.
        hashes={f:inputs.get(f) or sha(code(f)) for f in sorted(parts)}
        payload=''.join(h+'  '+f+'\n' for f,h in hashes.items())
        drawings[number]=[sha(payload.encode()),hashes]
    assert len(drawings)==22
    def emit(file,key,obj):
        Path(file).write_bytes(('window.'+key+'='+json.dumps(obj,separators=(',',':'),sort_keys=True)+';\n').encode())
    emit('drawing-ids.js','drawingIDs',drawings)
    emit('arcana/file-ids.js','fileIDs',{k:[v,inputs[k]] for k,v in downloads.items()})
    report={'algorithm':'SHA-256','media_identity':'source is the embedded work identifier. sha256 verifies downloaded bytes.', 'drawing_format':'Edition including Guide face and live inputs. SHA-256 of sorted UTF-8 lines: source digest, two spaces, relative path, LF. Source images precede metadata. Code uses LF.', 'drawings':{k:{'sha256':h,'files':parts} for k,(h,parts) in drawings.items()},'media':{k:{'sha256':v,'source':inputs[k]} for k,v in downloads.items()}}
    from urllib.parse import quote
    for key,item in report['media'].items():item['viewer']='arcana/index.html?asset='+quote(key,safe='')+'#home'
    Path('hashes.json').write_bytes((json.dumps(report,sort_keys=True,indent=1)+'\n').encode())
    print(len(drawings),'drawings',len(downloads),'files')
if __name__=='__main__':build('--deploy' in sys.argv)
