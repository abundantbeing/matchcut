import glob
import json
import os
import re
import subprocess
import sys

import numpy as np
import soundfile as sf
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

SR = 48000
NOTE = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
VCSL = 'https://github.com/sgossner/VCSL'
def midi(name):
    m = re.fullmatch(r'([A-G]#?)(-?\d)', name)
    return NOTE[m[1]] + 12 * (int(m[2]) + 1)


def filt(x, lo=None, hi=None):
    for f, kind in ((lo, 'hp'), (hi, 'lp')):
        x = sosfilt(butter(2, f, kind, fs=SR, output='sos'), x, axis=0) if f else x
    return x


class Score:
    def __init__(self, bpm, seconds):
        self.beat, self.seconds, self.n = 60 / bpm, seconds, int((seconds + 3) * SR)
        self.bus, self.gates, self.cache = {}, [], {}

    def load(self, path):
        if path not in self.cache:
            x, r = sf.read(path, always_2d=True)
            x = resample_poly(x, SR, r) if r != SR else x
            x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x[:, :2]
            loud = np.abs(x).max(1)
            x = x[max(0, int(np.argmax(loud > .02 * loud.max())) - 48):]
            self.cache[path] = x / max(1e-6, np.abs(x).max())
        return self.cache[path]

    def instrument(self, pattern, octave=0, pitch=r'_([A-G]#?-?\d)(?=[_.])'):
        files = sorted(glob.glob(pattern, recursive=True))
        if not files and '**' not in pattern:
            files = sorted(glob.glob(os.path.join(os.path.dirname(pattern), '**', os.path.basename(pattern)), recursive=True))
            places = sorted({os.path.dirname(f) for f in files})
            if len(places) > 1:
                raise SystemExit(f'{pattern} matches recordings in {len(places)} folders; name one: ' + ', '.join(os.path.relpath(d, os.path.dirname(pattern)) for d in places))
        found = {midi(re.search(pitch, f)[1]) + 12 * octave: f for f in files if re.search(pitch, f)}
        if not found:
            near = folders_with_sound(os.path.dirname(pattern.split('*')[0].rstrip('/')) or '.')
            raise SystemExit(f'no notes found for {pattern}' + (f'; folders with recordings near it: {", ".join(near[:12])}' if near else ''))
        return found

    def tune(self, notes):
        for p, f in list(notes.items())[::max(1, len(notes) // 4)]:
            x = self.load(f)[int(.08 * SR):int(.4 * SR)].mean(1); x = x - x.mean()
            like = {}
            for o in (-1, 0, 1, 2):
                lag = SR / (440 * 2 ** ((p + 12 * o - 69) / 12)); near = range(int(lag * .97), int(lag * 1.03) + 2)
                like[o] = max(float(x[q:] @ x[:-q]) for q in near) / float(x @ x)
            best = max(o for o in like if like[o] > .8 * max(like.values()))
            print(f.split('/')[-1], 'sounds right' if best == 0 else f'needs octave={best:+d}')

    def put(self, bus, path, t, gain=1., rate=1., start=0, length=None, reverse=False, lo=None, hi=None, fade_in=.001, fade_out=.02, pan=0.):
        x = self.load(path)[int(start * SR):]
        if rate != 1:
            i = np.arange(0, len(x) - 1, rate); j = i.astype(int); f = (i - j)[:, None]
            x = x[j] * (1 - f) + x[np.minimum(j + 1, len(x) - 1)] * f
        x = filt((x[:int(length * SR)] if length else x)[::-1 if reverse else 1], lo, hi).copy()
        a, z = min(len(x), int(fade_in * SR)), min(len(x), int(fade_out * SR))
        x[:a] *= np.linspace(0, 1, a)[:, None]; x[len(x) - z:] *= np.linspace(1, 0, z)[:, None]
        x = x * [1 - max(0, pan), 1 + min(0, pan)]
        s = int(t * SR); x = x[max(0, -s):]; s = max(0, s); e = min(self.n, s + len(x))
        if e > s:
            self.bus.setdefault(bus, np.zeros((self.n, 2)))[s:e] += gain * x[:e - s]

    def note(self, bus, notes, t, pitch, gain=1., **k):
        p = midi(pitch) if isinstance(pitch, str) else pitch
        near = min(notes, key=lambda q: abs(q - p))
        self.put(bus, notes[near], t, gain, rate=2 ** ((p - near) / 12), **k)

    def rise_to(self, bus, path, t, length, gain=1., **k):
        self.put(bus, path, t - length, gain, length=length, reverse=True, fade_in=.05, fade_out=.004, **k)

    def silence(self, a, b):
        self.gates.append((a, b))

    def mix(self, out, levels, room=.0, decay=1., duck=None, warmth=1., end_fade=.3):
        beds = {k: v * levels.get(k, 1.) for k, v in self.bus.items()}
        if duck:
            source, targets, amount = duck
            env = uniform_filter1d(np.abs(beds[source]).max(1), int(.08 * SR)); env /= env.max() + 1e-9
            for k in targets:
                beds[k] = beds[k] * (1 - amount * np.clip(env * 2, 0, 1))[:, None]
        x = sum(beds.values())
        if room:
            tail = np.random.default_rng(1).normal(size=(int(decay * SR), 2)) * np.exp(-6.9 * np.linspace(0, 1, int(decay * SR)))[:, None]
            wet = fftconvolve(x, filt(tail, 180, 5200), axes=0)[:self.n]
            x = x + wet * room * np.abs(x).max() / (np.abs(wet).max() + 1e-9)
        for a, z in self.gates:
            g = np.ones(self.n); g[int(a * SR):int(z * SR)] = 0; x = x * uniform_filter1d(g, int(.008 * SR))[:, None]
        x = filt(x, 30); x = np.tanh(x / np.abs(x).max() * warmth) / np.tanh(warmth)
        x = x[:int(self.seconds * SR)]; x[-int(end_fade * SR):] *= np.linspace(1, 0, int(end_fade * SR))[:, None]
        sf.write(out, x * .8, SR, subtype='PCM_24')
        with open(out + '.matchcut.json', 'w') as f:
            json.dump({'source': 'cc0-recordings', 'use': 'final'}, f)


def folders_with_sound(root, word=''):
    out = sorted({os.path.relpath(os.path.dirname(f), root) for f in glob.glob(os.path.join(root, '**', '*.wav'), recursive=True)})
    return [d for d in out if word.lower() in d.lower()]


def fetch(dest, folders):
    if not os.path.isdir(os.path.join(dest, '.git')):
        subprocess.run(['git', 'clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', VCSL, dest], check=True)
        subprocess.run(['git', '-C', dest, 'config', 'gc.auto', '0'], check=True)
    if folders:
        r = subprocess.run(['git', '-C', dest, 'checkout', 'HEAD', '--', *folders], capture_output=True, text=True)
        if r.returncode:
            raise SystemExit(f'VCSL has nothing at {" or ".join(folders)}: {r.stderr.strip().splitlines()[-1] if r.stderr.strip() else "no match"}. `git -C {dest} ls-tree -d -r --name-only HEAD` lists its folders without downloading anything')


if __name__ == '__main__':
    if len(sys.argv) >= 3 and sys.argv[1] == 'fetch':
        fetch(sys.argv[2], sys.argv[3:])
    elif len(sys.argv) >= 3 and sys.argv[1] == 'list':
        print('\n'.join(folders_with_sound(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '')))
    else:
        raise SystemExit('usage: sampler.py fetch <folder for VCSL> [VCSL folder ...] | sampler.py list <folder for VCSL> [word]')
