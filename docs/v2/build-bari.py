from pathlib import Path
import base64,hashlib,json,subprocess
import numpy as np
root=Path('C:/Dev/Projects/camera-game-lab/.worktrees/biri-biri')
rows=json.loads((root/'docs/bari-bari-audio.json').read_text(encoding='utf8'))
clips={}
for r in rows:
    path=root/r['path']
    src=Path('C:/Dev/AssetsShared/Audio/BariBari-CC0-v1')/r['sourceFile']
    assert r['license']=='CC0-1.0'
    for p,key in [(src,'sourceSha256'),(path,'sha256')]:
        assert hashlib.sha256(p.read_bytes()).hexdigest()==r[key]
    raw=subprocess.check_output(['ffmpeg','-v','error','-i',str(path),'-ar','24000','-ac','1','-f','f32le','-'])
    x=np.frombuffer(raw,'<f4')[:int(24000*dict(micro=.094,snap=.15,soft=.21,**{'break':.24})[r['key']])].copy()
    x[:24]*=np.linspace(0,1,24)
    x[-360:]*=np.linspace(1,0,360)
    x*=min(.095/np.std(x),.68/max(abs(x)))
    print(r['key'],len(x),np.std(x))
    clips[r['key']]=base64.b64encode((x*32767).astype('<i2').tobytes()).decode()
out=Path('studio/sound')
(out/'bari-pcm.js').write_text('// CC0 excerpts, mono 24 kHz PCM16. See bari-sources.json.\nglobalThis.BariPCM='+json.dumps(clips)+';\n',newline='\n')
(out/'bari-sources.json').write_text(json.dumps([ {k:r[k] for k in ['key','url','author','license','licenseUrl','sourceSha256','path','sha256','processing']} for r in rows],indent=2)+'\n',newline='\n')
