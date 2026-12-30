import json
import os
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parents[1] / 'skills' / 'score' / 'assets'))
from sampler import Score, filt
T = json.load(open(here / 'times.json')); B = 60 / T['bpm']; b = {k: v * B for k, v in T['beats'].items()}
s = Score(bpm=T['bpm'], seconds=15.0)
V = str(here / 'vcsl') + '/Idiophones/Struck Idiophones/'; M = str(here / 'vcsl') + '/Membranophones/Struck Membranophones/'
strum = {}
for lv in (1, 2, 3):
    strum[lv] = s.instrument(str(here / 'vcsl') + f'/Chordophones/Composite Chordophones/Strumstick/Finger/*_vl{lv}_*.wav', octave=1)
caj = lambda h, d, r=1: f'{V}Cajon/Cajon_hit{h}_{d}_rr{r}.wav'
drum = lambda z, k, v, r=1: f'{M}Frame Drum/HDrum{z}_{k}_v{v}_rr{r}_Sum.wav'
log = lambda z, v: f'{V}Slit Drum/LogDrum{z}_MedM_v{v}_rr1_Sum.wav'
wood = [f'{V}Woodblock/wood_click_pp_rr{i}.wav' for i in (1, 2, 3)]
bell = f'{V}Hand Bells, Nepalese/HB_2.wav'


def h1(i):
    h = (i * 2654435761) & 0xffffffff; h ^= h >> 15; h = (h * 2246822519) & 0xffffffff; h ^= h >> 13
    return (h & 0xffff) / 65535


def pluck(t, p, g=.7, lv=2, pan=0., **k):
    k.setdefault('length', .95 if g < .55 else 1.25); s.note('strings', strum[lv], t, p, g, pan=pan, fade_out=k['length'] * .8, **k)


def chord(t, notes, g=.6, lv=3, gap=.014, **k):
    for i, p in enumerate(notes): pluck(t + i * gap, p, g * (1 - .06 * i), lv, pan=-.25 + .5 * i / max(1, len(notes) - 1), **k)


def letters(text, z, tl, stag, g=.30, lo=.62, a=-.7, e=.3):
    k = 0
    for i, c in enumerate(text):
        if c == ' ': continue
        t = tl + stag * k + .028 * h1(i * 3 + int(z * 10) + 77); k += 1
        small = c in ".,'"
        s.put('clicks', wood[(i * 7 + k) % 3], t, g * (.5 if small else .8 + .4 * h1(i + 40)), rate=lo * (1.35 if small else .9 + .25 * h1(i + 9)), length=.11, hi=5200, pan=a + (e - a) * i / len(text))


t = b['box_land']
s.put('hits', caj(1, 'fff'), t, 1.25, rate=.82, pan=.15); s.put('hits', drum('L', 'Hit', 3), t, 1.0, rate=.62, length=.6, fade_out=.4)
s.put('hits', caj(3, 'f'), t + .235, .32, rate=.9, pan=.15); s.put('hits', bell, t + .02, .05, rate=2.4, length=.3, fade_out=.2, pan=-.5)
s.put('hits', bell, t + .16, .03, rate=2.5, length=.25, fade_out=.2, pan=-.5)
letters('Saturday,', -.2, b['sat_line'], .026); letters('by eight.', 1.6, b['by_line'], .026, lo=.56)

for q, notes in ((2.5, ['D3', 'A3', 'D4']), (3.0, ['F#4']), (3.25, ['A4']), (3.5, ['D3', 'A3', 'E4']), (3.75, ['F#4'])): chord(q * B, notes, .55, 2)
t = b['pop']; chord(t, ['D3', 'A3', 'D4', 'F#4', 'A4'], .75, 3, .010)
s.put('hits', caj(2, 'f'), t, .5, rate=1.25, pan=.2); s.put('hits', log('Hi', 2), t, .3, rate=1.9, pan=.2)
s.put('hits', drum('S', 'HitMuted', 2), b['egg_land'], .30, rate=1.5, pan=-.1)
s.put('hits', bell, b['toast_land'], .13, rate=1.7, length=.4, fade_out=.3, pan=-.5); s.put('hits', caj(3, 'mp'), b['toast_land'], .38, rate=1.3, pan=-.5)
s.put('hits', drum('S', 'HitMuted', 2, 2), b['tomato_land'], .75, rate=1.1, pan=-.1)
s.put('hits', caj(2, 'mp'), b['lid_land'], .22, rate=1.0, pan=-.8)
letters('Eggs first.', 1.3, b['eggs_first'], .022); letters('Opinions later.', 2.95, b['opinions'], .020, lo=.56)

run = ['D4', 'F#4', 'A4', 'D5', 'B4', 'A4', 'F#4', 'A4', 'E4', 'A4', 'C#5', 'E5', 'D5', 'B4', 'A4']
for i, p in enumerate(run): pluck((5 + i * .25) * B + .006 * h1(i + 3), p, .50 + .14 * (i % 2 == 0), 2, pan=-.4 + .055 * i)
for q, p in ((5, 'D3'), (6, 'B3'), (7, 'G3'), (8, 'A3')): pluck(q * B, p, .62, 3); s.put('pulse', caj(1, 'mp'), q * B, .30); 
for q in (5.5, 6.5, 7.5, 8.5): s.put('pulse', caj(3, 'p', 1 + int(q) % 2), q * B, .34, rate=1.15, pan=.25)
x = 5.0 * B
while x < b['egg_rim']: s.put('roll', f'{V}Cabasa/Cabasa1_Rub_v1_rr{1 + int(x * 10) % 2}_Mid.wav', x, .05, rate=.55, hi=2600, length=.2, fade_in=.05, fade_out=.08, pan=-.5 + 1.1 * (x / B - 5) / 4); x += .16

t = b['egg_rim']; s.put('hits', bell, t, .26, rate=2.02, length=.9, fade_out=.6, pan=.35); s.put('hits', wood[0], t, .35, rate=1.2, length=.08, pan=.35)
t = b['splat'] - .13; s.put('hits', f'{V}Claves/Claves1_Hit_v2_rr1_Mid.wav', t, .22, rate=1.7, length=.05); s.put('hits', wood[1], t + .012, .4, rate=1.9, length=.05); s.put('hits', wood[2], t + .03, .25, rate=2.3, length=.05)
t = b['splat']; s.put('hits', f'{V}Claps/SoloClap_vl3.wav', t, .55, rate=.55, hi=1500, length=.22, fade_out=.1); s.put('hits', drum('L', 'HitMuted', 2), t, .55, rate=.95)
chord(t, ['G3', 'D4', 'B4'], .42, 2, length=.7)
s.put('hits', wood[1], b['shell_a'], .22, rate=1.5, length=.06, pan=-.6); s.put('hits', wood[2], b['shell_b'], .22, rate=1.7, length=.06, pan=.5)
x = b['splat'] + .05; i = 0
while x < b['sq_land'] - .1:
    f = min(1, (b['sq_land'] - x) / .5) * min(1, .35 + (x - b['splat']) / .6)
    s.put('sizzle', f'{V}Shaker, Small/Mid_Shaker_Roll_Fast_rr{1 + i % 2}.wav', x, .10 * f, rate=1.5 + .3 * h1(i), start=.1 + .3 * h1(i + 5), length=.34, lo=4200, fade_in=.1, fade_out=.14, pan=-.3 + .6 * h1(i + 8))
    if h1(i + 50) > .35: s.put('sizzle', wood[i % 3], x + .1 * h1(i + 61), .05 * f, rate=3.2, length=.02, lo=2500, pan=-.4 + .8 * h1(i + 71))
    x += .12; i += 1

for k, g in (('thunk1', .62), ('thunk2', .95)):
    s.put('hits', log('Lo', 3), b[k], .75 * g, rate=.5, pan=-.75 + .25 * g); s.put('hits', drum('L', 'Hit', 3), b[k], .85 * g, rate=.72, pan=-.4); s.put('hits', caj(1, 'f'), b[k], .5 * g, rate=.75, pan=-.5)
pluck(b['thunk2'] + .5 * B, 'G#4', .30, 1)
t = b['sq_hop']
for i, p in enumerate(['G#3', 'B3', 'D4', 'E4', 'G#4']): pluck(t + .1 + i * .062, p, .40 + .05 * i, 2, pan=-.4 + .2 * i)


def thud(t, g, pan, r=1.):
    s.put('hits', log('Lo', 3), t, .62 * g, rate=r, pan=pan); s.put('hits', caj(1, 'f', 1 + int(t * 7) % 2), t, .55 * g, rate=.95 * r, pan=pan); s.put('hits', drum('L', 'HitMuted', 3), t, .35 * g, rate=.9 * r)


thud(b['sq_land'], 1.25, -.35, .94); chord(b['sq_land'], ['E3', 'B3', 'E4', 'G#4'], .60, 3)
letters('One makes', 1.3, b['one_line'], .024); letters('no sense.', 3.2, b['one_line'] + .16, .024, lo=.56)
for i in range(1, 7): thud(b[f'roll{i}'], .72 + .1 * (i % 3 == 0), -.5 + .12 * i, 1 + .025 * (i % 2))
for q, p in ((13.75, 'E4'), (14.25, 'G#4'), (14.75, 'B4'), (15.0, 'G#4')): pluck(q * B, p, .48, 2, pan=.2)
for i, p in enumerate(['A3', 'C#4', 'E4', 'G#4', 'A4', 'C#5']): pluck(b['leap'] + .08 + i * .07, p, .38 + .04 * i, 2, pan=-.3 + .12 * i)
thud(b['leap_land'], 1.2, -.3, .94); chord(b['leap_land'], ['A3', 'E4', 'A4', 'C#5'], .62, 3)
letters("That's the", 1.3, b['good_line'], .024); letters('good one.', 3.2, b['good_line'] + .16, .024, lo=.56)
for q, p in ((16.75, 'E4'), (17.25, 'A4'), (17.75, 'C#5'), (18.25, 'E5')): pluck(q * B, p, .50, 2, pan=.25)
for q in (13, 14, 15, 17, 18): s.put('pulse', caj(3, 'p', 1 + q % 2), (q + .5) * B, .26, rate=1.15, pan=.25)

for i, p in enumerate(['A3', 'B3', 'C#4', 'D4', 'E4', 'F#4', 'G4', 'A4', 'B4']):
    t = b['letters'] + .25 * B + .2 * B * i + .028 * h1((i + 1) * 3 + int(-.95 * 10) + 77); pluck(t, p, .46, 2, pan=-.5 + .12 * i); s.put('hits', bell, t, .035, rate=3 + .12 * i, length=.12, fade_out=.1, pan=-.5 + .12 * i); s.put('clicks', wood[i % 3], t, .28, rate=.8, length=.1, pan=-.5 + .12 * i)
thud(b['hop2'], .7, -.7); thud(b['hop2'] + .625 * B, .75, -.65); thud(b['sq_set'], 1.05, -.55, .94)
t = b['sq_set'] + .16; i = 0
while t < b['crack'] - .03: s.put('clicks', wood[i % 3], t, .05 + .20 * ((t - b['sq_set']) / (b['crack'] - b['sq_set'])) ** 2, rate=1.5 + .5 * (i % 2), length=.03, pan=-.55); t += .034; i += 1
t = b['crack']; s.put('hits', f'{V}Claves/Claves1_Hit_v3_rr1_Mid.wav', t, .30, rate=1.5, length=.06, pan=-.4); s.put('hits', wood[1], t + .010, .6, rate=1.7, length=.06, pan=-.45); s.put('hits', wood[2], t + .028, .4, rate=2.2, length=.05, pan=-.4)
s.put('hits', f'{V}Claps/SoloClap_vl2.wav', t + .03, .30, rate=.6, hi=1600, length=.2, fade_out=.1, pan=-.4); s.put('hits', drum('L', 'HitMuted', 3), t, .5, rate=.9)
chord(t, ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], .85, 3, .012, length=2.2)
s.put('clicks', wood[0], t + .75 * B, .30, rate=1.4, length=.07, pan=-.7); s.put('clicks', wood[1], t + B, .30, rate=1.55, length=.07, pan=-.55)
letters('Get up for this.', 1.42, b['tag'], .022, g=.36, a=-.6, e=.6)
chord(b['tag'], ['G3', 'D4', 'G4', 'B4'], .55, 2); pluck((22.5) * B, 'D5', .4, 2, pan=.3)
t = b['card']; s.put('hits', caj(3, 'f', 2), t, .36, rate=1.05); s.put('hits', f'{V}Claps/SoloClap_vl1.wav', t, .22, rate=.7, hi=2600, length=.12)
chord(t, ['A3', 'E4', 'A4', 'C#5'], .5, 2); pluck(23.25 * B, 'E5', .38, 2, pan=.3)
t = b['tomato_back']; s.put('hits', drum('S', 'HitMuted', 2, 2), t, .28, rate=1.15, pan=.7)
chord(t, ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], .62, 2, .03, length=3); pluck(t + .75 * B, 'G#4', .20, 1, pan=.2); pluck(t + 1.0 * B, 'A4', .30, 1, pan=.3, length=2.5)

for k, g in (('strings', .9), ('hits', .8), ('clicks', .5)): s.bus[k] = s.bus[k] + g * filt(s.bus[k], lo=2300)
s.silence(b['crack'] - .028, b['crack'] - .002)
os.makedirs(here / 'out', exist_ok=True)
s.mix(str(here / 'out' / 'score.wav'), {'strings': .95, 'hits': 1.0, 'clicks': .8, 'pulse': .8, 'sizzle': 2.2, 'roll': .8}, room=.13, decay=.55, warmth=1.5)
