"""Extract only verified PCM literals from the local Lumina snapshot. No TS execution."""
import base64, hashlib, json, re, subprocess
from pathlib import Path
import numpy as np

root = Path('../lumina-sfx-source')
out = Path('studio/sound')
catalog = json.loads((root/'sources/recordings.json').read_text(encoding='utf8'))['sources']
clips, credits = {}, []
for key, stem, duration in [('shell','eggshell-pinch',.172),('snow','packed-snow-footstep',.146),('air','atlas-bubbles',.165)]:
    entry = next(e for e in catalog if e['file']==f'recipes/_recordings/{stem}.ts')
    assert entry['license']=='CC0-1.0'
    text = (root/entry['file']).read_text(encoding='utf8').split('takes: [')[1]
    encoded = ''.join(re.findall(r"'([A-Za-z0-9+/=]+)'",text))
    clips[key] = []
    for take in entry['takes']:
        size = (take['frames']*2+2)//3*4
        raw = base64.b64decode(encoded[:size],validate=True)
        encoded = encoded[size:]
        assert hashlib.sha256(raw).hexdigest()==take['sha256']
        audio = subprocess.check_output(['ffmpeg','-v','error','-f','s16le','-ar',str(entry['sampleRate']),
            '-ac','1','-i','-','-af','highpass=f=210,lowpass=f=6800','-ar','24000','-f','f32le','-'],input=raw)
        x = np.frombuffer(audio,'<f4')
        n = round(duration*24000)
        # Align the leading edge of a strong cluster, reserving space for its decay.
        env = np.sqrt(np.mean(x[:len(x)//120*120].reshape(-1,120)**2,axis=1))
        i = max(0,int(np.argmax(env>.46*env.max()))*120-60)
        y = x[i:i+n].copy()
        assert len(y)>1200
        y[:36] *= np.linspace(0,1,36)
        y[-540:] *= np.linspace(1,0,540)
        y *= min(.081/np.std(y),.65/max(abs(y)))
        print(key,i,len(y),round(float(np.std(y)),3))
        take['offset24k'],take['frames24k'] = i,len(y)
        clips[key].append(base64.b64encode((y*32767).astype('<i2').tobytes()).decode())
    assert not encoded
    credits.append(entry)
(out/'fracture-pcm.js').write_text('// 24 kHz mono PCM16 LE. See fracture-sources.json and Lumina-LICENSE.txt.\nglobalThis.FracturePCM='+json.dumps(clips)+';\n',newline='\n')
(out/'fracture-sources.json').write_text(json.dumps(dict(upstream='https://github.com/LuminaBench/lumina-sfx/tree/81939e56b880532b2cb094954a50c5aa7a2ea302',sources=credits),indent=2)+'\n',newline='\n')
