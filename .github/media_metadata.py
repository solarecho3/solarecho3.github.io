"""Tag the disposable Pages checkout, leaving masters and encoded pixels intact."""
import struct, subprocess, zlib
from pathlib import Path
URL = b'https://hyper-human.io/'
FIELD = b'<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:source>'+URL+b'</dc:source></rdf:Description>'
XMP = (b'<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
       + FIELD + b'</rdf:RDF></x:xmpmeta>')
PNG_KEY = b'XML:com.adobe.xmp'+bytes(5)

def png(data):
    pos = 8
    while pos < len(data):
        end = pos + int.from_bytes(data[pos:pos+4],'big') + 12
        part = data[pos+4:end-4]
        if part.startswith((b'iTXt'+PNG_KEY, b'tEXt'+PNG_KEY[:-4])):
            assert b'</rdf:RDF>' in part
            part = part.replace(b'tEXt'+PNG_KEY[:-4], b'iTXt'+PNG_KEY, 1).replace(b'</rdf:RDF>',FIELD+b'</rdf:RDF>',1)
            break
        if part.startswith(b'IDAT'):
            assert b'xmpmeta' not in data
            end = pos
            part = b'iTXt'+PNG_KEY+XMP
            break
        pos = end
    else:
        raise ValueError('Missing PNG data')
    return data[:pos]+struct.pack('>I',len(part)-4)+part+struct.pack('>I',zlib.crc32(part))+data[end:]

def webp(data):
    assert data[:4]==b'RIFF' and data[8:12]==b'WEBP' and b'XMP ' not in data
    chunks = data[12:]
    if chunks.startswith(b'VP8X'):
        chunks = chunks[:8]+bytes([chunks[8]|4])+chunks[9:]
    else:
        flags = 4
        if chunks.startswith(b'VP8L'):
            bits = int.from_bytes(data[21:25],'little')
            w,h = bits & 16383, (bits>>14)&16383
            flags |= (bits>>24)&16
        else:
            assert chunks.startswith(b'VP8 ')
            w,h = [(n&16383)-1 for n in struct.unpack('<HH',data[26:30])]
        chunks = b'VP8X'+struct.pack('<II',10,flags)+w.to_bytes(3,'little')+h.to_bytes(3,'little')+chunks
    body = b'WEBP'+chunks+b'XMP '+struct.pack('<I',len(XMP))+XMP+bytes(len(XMP)%2)
    return b'RIFF'+struct.pack('<I',len(body))+body

def tag(data,ext):
    if FIELD in data:
        return data
    if ext=='.png':
        return png(data)
    if ext=='.webp':
        return webp(data)
    if ext=='.svg':
        assert b'</svg>' in data
        return data.replace(b'</svg>',b'<metadata>'+XMP+b'</metadata></svg>',1)
    assert data[:2]==b'\xff\xd8' and b'xmpmeta' not in data
    chunk = b'http://ns.adobe.com/xap/1.0/\0'+XMP
    pos = 2
    while data[pos:pos+2] in (b'\xff\xe0',b'\xff\xe1'):
        pos += 2+int.from_bytes(data[pos+2:pos+4],'big')
    return data[:pos]+b'\xff\xe1'+struct.pack('>H',len(chunk)+2)+chunk+data[pos:]

def assets():
    for name in subprocess.check_output(['git','ls-files','-z']).decode().split('\0'):
        p = Path(name)
        if p.suffix.lower() in ('.jpg','.jpeg','.webp','.png','.svg'):
            yield p
        elif p.suffix.lower() in ('.gif','.avif','.mp3','.mp4','.m4a','.webm','.ogg','.wav','.flac','.mov','.pdf'):
            raise ValueError(f'Add a source metadata handler before publishing {name}')

if __name__=='__main__':
    for p in assets():
        p.write_bytes(tag(p.read_bytes(),p.suffix.lower()))
