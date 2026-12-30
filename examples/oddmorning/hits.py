import json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from pathlib import Path
here = Path(__file__).resolve().parent
x, r = sf.read(here / 'out' / 'score.wav'); m = x.mean(1); T = json.load(open(here / 'times.json')); B = 60 / T['bpm']
e = np.abs(m); w = int(.004 * r); e = np.convolve(e, np.ones(w) / w, 'same'); worst = 0
for k in ['box_land', 'pop', 'egg_land', 'toast_land', 'tomato_land', 'egg_rim', 'splat', 'thunk1', 'thunk2', 'sq_land', 'roll1', 'roll2', 'roll3', 'leap_land', 'roll4', 'roll5', 'roll6', 'hop2', 'sq_set', 'crack', 'tag', 'card', 'tomato_back']:
    t = T['beats'][k] * B; i = int((t - .06) * r); seg = np.log(e[i:i + int(.14 * r)] + 1e-4); d = seg[int(.006 * r):] - seg[:-int(.006 * r)]; o = np.argmax(d) / r + .006 - .06; worst = max(worst, abs(o)); print(f'{k:12s} {t:6.3f} {o * 1000:+5.0f} ms')
print('worst', round(worst * 1000))
for a, z, n in ((0, 2.3, 'box'), (2.3, 5.4, 'race'), (5.5, 7.1, 'macro'), (7.2, 10.8, 'square'), (10.8, 12.2, 'letters'), (12.25, 15, 'end')):
    q = m[int(a * r):int(z * r)]; print(n, 'rms', round(20 * np.log10(np.sqrt((q ** 2).mean())), 1), [round(20 * np.log10(np.sqrt((sosfilt(butter(3, f, 'bp', fs=r, output='sos'), q) ** 2).mean()) + 1e-9), 1) for f in ((30, 150), (150, 400), (400, 2000), (2000, 6000), (6000, 16000))])
