"""Run from checkout root with Python, numpy and ffmpeg. No network."""
from pathlib import Path
import base64, hashlib, json, subprocess
import numpy as np

shared = Path('C:/Dev/AssetsShared/Audio/SoapBall-CC0-v1')
old = Path('../ASMR_MUSOU_v0.1_playable/asmr-musou-v13-world-atelier/docs/v1.4')
out = Path('studio/sound')
manifest = json.loads((old/'SOUND_SOURCES.json').read_text(encoding='utf8'))
sources, audio = {}, {}

def checked(path, digest):
    assert hashlib.sha256(path.read_bytes()).hexdigest() == digest
    return str(path)

def decode(key, path, info):
    raw = subprocess.check_output(['ffmpeg','-v','error','-i',path,'-ac','1','-af',
        'highpass=f=170,lowpass=f=6100','-ar','16000','-f','f32le','-'])
    audio[key] = np.frombuffer(raw, '<f4')
    sources[key] = info

for r in json.loads((shared/'sources.json').read_text(encoding='utf8')):
    assert r['license']=='CC0-1.0'
    page = checked(shared/r['licenseEvidenceFile'],r['licenseEvidenceSha256'])
    assert b'publicdomain/zero/1.0' in Path(page).read_bytes()
    decode(r['key'], checked(shared/r['sourceFile'],r['sha256']),
           {k:r[k] for k in ['title','author','url','license','sha256','licenseEvidenceSha256','sourceFormat']})
for r in manifest['assets']:
    k = r['name']
    if k not in ('jelly','beadslime','sponge'): continue
    assert r['recordings'] and all(a['license']=='CC0-1.0' for a in r['recordings'])
    decode(k, checked(Path('../lumina-render-v14/source-wav')/(k+'.wav'),r['sourceWavSha256']),r)

# Audition-length direct foley takes. Locate the first substantial onset near each mark.
marks = {'paper':[.27,1.27,4.13,5.22,6.45,9.81], 'shells':[.48,.96,1.27,1.65,2.02,2.66],
         'sugar':[.34,1.08,3.52,6.7,10.56,12.2], 'jelly':[0], 'beadslime':[0], 'sponge':[0]}
clips = {}
for k, times in marks.items():
    clips[k] = []
    for t in times:
        x = audio[k][round(t*16000):]
        start = max(0,int(np.argmax(abs(x[:1280])>.4*abs(x[:1280]).max()))-32)
        x = x[start:start+4480]
        assert len(x)>800 and np.std(x)>1e-6
        clips[k].append(base64.b64encode((x*(30000/abs(x).max())).astype('<i2').tobytes()).decode())
(out/'texture-pcm.js').write_text('// Game audio only. See texture-sources.json. Mono PCM16 LE, 16 kHz.\n' +
    'globalThis.TexturePCM='+json.dumps(clips,separators=(',',':'))+';\n',encoding='utf8',newline='\n')
(out/'texture-sources.json').write_text(json.dumps(dict(luminaCommit=manifest['upstream'],
    license='Lumina-LICENSE.txt for rendered cues. CC0-1.0 for third-party recordings.',
    marksSeconds=marks,sources=sources),indent=2,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')
