"""Extract SHA-256 verified CC0-1.0 ice, glass, water, and metallic foley from local Lumina snapshot."""
import base64, hashlib, json, re, subprocess
from pathlib import Path
import numpy as np

root = Path('../lumina-sfx-source')
out = Path('studio/sound')
catalog = json.loads((root / 'sources/recordings.json').read_text(encoding='utf8'))['sources']

# (bank_key, recording_stem, duration_sec, hp_hz, lp_hz, target_rms)
SPECS = [
    ('ice',     'milestone-ice',          0.22, 260,  9500, 0.088),
    ('crystal', 'window-glass-shatter',   0.18, 950, 10500, 0.072),
    ('clink',   'field-glass-lid',        0.16, 700, 10000, 0.075),
    ('drop',    'water-drops-from-spout', 0.21, 180,  7500, 0.085),
    ('latch',   'car-seat-belt-click',    0.13, 320, 10500, 0.085),
    ('micro',   'response-microclick',    0.07, 450, 10500, 0.080),
    ('metal',   'coin-pile-drop',         0.20, 500, 10500, 0.082),
]

clips, credits = {}, []
for key, stem, duration, hp, lp, target_rms in SPECS:
    entry = next(e for e in catalog if e['file'] == f'recipes/_recordings/{stem}.ts')
    assert entry['license'] == 'CC0-1.0', f"{stem} is not CC0-1.0!"
    text = (root / entry['file']).read_text(encoding='utf8').split('takes: [')[1]
    encoded = ''.join(re.findall(r"'([A-Za-z0-9+/=]+)'", text))
    clips[key] = []
    out_takes = []
    for take in entry['takes']:
        size = (take['frames'] * 2 + 2) // 3 * 4
        raw = base64.b64decode(encoded[:size], validate=True)
        encoded = encoded[size:]
        assert hashlib.sha256(raw).hexdigest() == take['sha256'], f"SHA256 mismatch on {stem}"
        af = f'highpass=f={hp},lowpass=f={lp}'
        audio = subprocess.check_output(
            ['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(entry['sampleRate']),
             '-ac', '1', '-i', '-', '-af', af, '-ar', '24000', '-f', 'f32le', '-'],
            input=raw
        )
        x = np.frombuffer(audio, '<f4')
        n = min(len(x), round(duration * 24000))
        if len(x) >= 240:
            env = np.sqrt(np.mean(x[:len(x) // 120 * 120].reshape(-1, 120) ** 2, axis=1))
            i = max(0, int(np.argmax(env > 0.42 * env.max())) * 120 - 48)
        else:
            i = 0
        if i + n > len(x):
            i = max(0, len(x) - n)
        y = x[i:i + n].copy()
        assert len(y) > 400
        fade_in = min(24, len(y) // 10)
        fade_out = min(480, len(y) // 3)
        y[:fade_in] *= np.linspace(0, 1, fade_in)
        y[-fade_out:] *= np.linspace(1, 0, fade_out)
        peak = float(np.max(np.abs(y))) or 1e-6
        rms = float(np.sqrt(np.mean(y ** 2))) or 1e-6
        y *= min(target_rms / rms, 0.68 / peak)
        print(f"{key:8s} {stem:24s} offset={i:5d} len={len(y):4d} rms={float(np.sqrt(np.mean(y**2))):.3f} peak={float(np.max(np.abs(y))):.3f}")
        t_rec = dict(take)
        t_rec['offset24k'] = int(i)
        t_rec['frames24k'] = int(len(y))
        t_rec['filter'] = af
        out_takes.append(t_rec)
        clips[key].append(base64.b64encode((y * 32767).astype('<i2').tobytes()).decode())
    assert not encoded, f"Leftover base64 data in {stem}"
    credit = dict(entry)
    credit['key'] = key
    credit['takes'] = out_takes
    credits.append(credit)

(out / 'tactile-pcm.js').write_text(
    '// 24 kHz mono PCM16 LE. CC0-1.0 real foley for tactile polish. See tactile-sources.json and Lumina-LICENSE.txt.\n'
    'globalThis.TactilePCM=' + json.dumps(clips) + ';\n',
    encoding='utf8', newline='\n'
)
(out / 'tactile-sources.json').write_text(
    json.dumps(dict(
        upstream='https://github.com/LuminaBench/lumina-sfx/tree/81939e56b880532b2cb094954a50c5aa7a2ea302',
        license='CC0-1.0 (commercial use permitted, no attribution required; Lumina-LICENSE.txt applies to repo snapshot)',
        sources=credits
    ), indent=2) + '\n',
    encoding='utf8', newline='\n'
)
print('Wrote tactile-pcm.js:', (out / 'tactile-pcm.js').stat().st_size, 'bytes')
