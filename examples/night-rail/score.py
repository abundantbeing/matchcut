import json
import os
import sys
from pathlib import Path

import numpy as np

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parents[1] / 'skills' / 'score' / 'assets'))
from sampler import Score

T = json.load(open(here / 'times.json'))
s = Score(T['bpm'], T['end'] * 60 / T['bpm'])
B = s.beat
V = str(here / 'vcsl') + '/'
IDIO, AERO = V + 'Idiophones/Struck Idiophones/', V + 'Aerophones/Edge-blown Aerophones/'
vibes = s.instrument(IDIO + 'Vibraphone/Hard Mallets/*_v3_*.wav', octave=1)
soft = s.instrument(IDIO + 'Vibraphone/Soft Mallets/*_v2_*.wav', octave=1)
organ = s.instrument(AERO + 'Pipe Organ/Quiet/*.wav', octave=1)
horn = s.instrument(AERO + 'Pipe Organ/Loud/*.wav', octave=1, pitch=r'_([A-G]#?-?\d)\.')
pedal = s.instrument(AERO + 'Pipe Organ/Quiet Pedal/*.wav', octave=1)
wood = [IDIO + f'Woodblock/wood_click_{n}.wav' for n in ('f_rr1', 'f_rr2', 'mp', 'pp_rr1', 'pp_rr2', 'pp_rr3')]
brake = [IDIO + f'Brake Drum/BrakeDrum1_YarnM_v{n}_rr1_Mid.wav' for n in (1, 2, 3)]
box = [IDIO + f'Cajon/Cajon_hit{n}_rr{r}.wav' for n in ('1_f', '2_f', '3_f') for r in (1, 2)]
BASS = V + 'Membranophones/Struck Membranophones/Bass Drum 1/BDrumNew_hit_v3_rr1_Sum.wav'
HAMMER = IDIO + 'Brake Drum/BrakeDrum2_Hammer3_v3_rr1_Mid.wav'
CLAVE = IDIO + 'Claves/Claves1_Hit_v3_rr1_Mid.wav'
CRANK = IDIO + 'Ratchet/Ratchet1_Crank_rr1_Mid.wav'
CLOTH = IDIO + 'Shaker, Large/LShaker_Shake1U_rr1_Mid.wav'
SLOW = IDIO + 'Ratchet/Ratchet1_Slow_rr1_Mid.wav'
FRAME = 1 / 60


def joint(beat, gain=1., muffled=False, k=0):
    top = 420 if muffled else None
    for i, (late, g) in enumerate(((0, 1), (.115, .72))):
        t = beat * B + late
        s.put('rail', box[(k + i) % 2], t, .85 * g * gain, rate=1 - .06 * i, hi=top, pan=-.1 + .2 * i)
        s.put('rail', brake[(k + i) % 2 + 1], t, .30 * g * gain, rate=.5 - .03 * i, length=.3, fade_out=.2, hi=top or 7000, pan=-.1 + .2 * i)
        if not muffled:
            s.put('rail', wood[2 + (k + i) % 4], t, .22 * g * gain, rate=.62, pan=.2 * i)
            s.put('rail', HAMMER, t, .13 * g * gain, rate=1.25 - .1 * i, length=.12, fade_out=.1, lo=1500, pan=.25 * i)


def chord(bus, bank, notes, start, stop, gain, rise=.12, fall=.35, **k):
    for i, n in enumerate(notes):
        s.note(bus, bank, start * B, n, gain, length=(stop - start) * B + fall, fade_in=rise, fade_out=fall, pan=-.35 + .7 * i / max(1, len(notes) - 1), **k)


def chime(beat, note, gain=.8, pan=0.):
    s.note('chime', vibes, beat * B, note, gain * .75, pan=pan, length=2.6, fade_out=1.6)
    s.note('chime', soft, beat * B, note, gain * .4, pan=-pan, length=2.6, fade_out=1.6)


def stop(beat, gain=1.):
    s.put('hits', box[0], beat * B, .9 * gain)
    s.put('hits', brake[2], beat * B, .4 * gain, rate=.75, length=.5, fade_out=.3)
    s.put('hits', wood[0], beat * B, .25 * gain, rate=.8)


for k, b in enumerate((0, .75)):
    joint(b, .8, k=k)
stop(T['arrive'])
chime(T['arrive'], 'F#5', .8, .1)
chime(2, 'D5', .72)
chime(T['book'], 'A4', .8, -.2)
s.put('hits', wood[1], T['book'] * B, .3, pan=-.4)
s.put('hits', CLAVE, T['lampDrop'] * B + 11 * FRAME, .3, rate=.7)

chord('pedal', pedal, ['D2'], 0, T['depart'], .5, rise=.3)
chord('horn', horn, ['D4', 'F#4', 'A4', 'B4'], T['depart'], T['depart'] + .55, .30, rise=.05, fall=.12, hi=3600)
chord('horn', horn, ['D4', 'F#4', 'A4', 'B4'], T['depart'] + .75, T['depart'] + 2.1, .34, rise=.05, fall=.25, hi=3600)

chord('organ', organ, ['D3', 'A3', 'F#4'], T['depart'] + .5, T['junction'], .30, rise=.5)
chord('pedal', pedal, ['D2'], T['depart'], T['junction'], .55)
for k, b in enumerate((4, 5, 6, 7)):
    joint(b, 1 if k else .85, k=k)
chime(5, 'A4', .85, .2)
chime(6.5, 'B4', .85, .2)
chime(7, 'D5', .6, .1)

s.put('hits', CRANK, T['points'] * B - .10, .30, rate=.8, pan=.3)
s.put('hits', HAMMER, T['points'] * B, .55, rate=.7, length=.5, fade_out=.3, pan=.3)
s.put('hits', box[2], T['points'] * B, .6)
for b, g in ((8, 1.1), (8.375, .8), (8.75, .9), (9.3889, 1.05), (10, .85), (10.6, .6)):
    joint(b, g, k=int(b * 8))
chord('organ', organ, ['G3', 'B3', 'D4', 'F#4'], T['junction'], T['bedStop'], .28, rise=.15, fall=.5)
chord('pedal', pedal, ['G2'], T['junction'], T['bedStop'], .55, fall=.5)
chime(8, 'F#5', .7, .3)
chime(8.75, 'D5', .7, .1)
chime(9.3889, 'B4', .8, -.1)

HISS = [IDIO + f'Shaker, Large/LShaker_Shake1{n}_Mid.wav' for n in ('D_rr2', 'U_rr1', 'D_rr3', 'U_rr4')]
for k in range(30):
    b = T['depart'] + .25 * k
    if b < T['bedStop'] - .1:
        s.put('noise', HISS[k % 4], b * B, .16 + .05 * (k % 2) + .06 * (b >= T['junction']), rate=.8, lo=1800, pan=.25 if k % 2 else -.25)
stop(T['bedStop'], .55)
s.put('noise', CLOTH, T['bedStop'] * B + .02, .5, rate=.55, length=(T['asleep'] - T['bedStop']) * B, fade_in=.08, fade_out=.05, lo=700, hi=6500)
s.put('hits', box[4], T['asleep'] * B, .45, rate=.85, hi=900)
chime(T['asleep'], 'D4', .7)

arrive = T['windowStop']
s.rise_to('noise', CLOTH, arrive * B, .7, .28, rate=.5, lo=300, hi=5000)
s.put('hits', BASS, arrive * B, .85)
s.put('hits', box[1], arrive * B, .55)
chord('organ', organ, ['B2', 'F#3', 'A3', 'D4', 'E4'], arrive, T['flap'] + .375, .34, rise=.06, fall=.3)
chord('pedal', pedal, ['B1'], arrive, T['flap'] + .375, .6, rise=.03)
chime(arrive, 'F#5', .8, .2)
chime(15, 'E5', .62, .1)
chime(15.75, 'B4', .62, -.1)
for k, b in enumerate((15, 16)):
    joint(b, 1.1, True, k)

land = T['morning']
s.put('noise', SLOW, T['flap'] * B, .6, rate=1.5, length=(land - T['flap']) * B, fade_in=.02, fade_out=.02, lo=900, hi=7000)
s.put('hits', wood[0], land * B, .5, rate=.7)
s.put('hits', box[3], land * B, .85)
chord('organ', organ, ['G3', 'D4', 'F#4', 'A4', 'B4'], T['flap'] + .375, 18.9, .30, rise=.1, fall=.12)
chord('pedal', pedal, ['G2'], T['flap'] + .375, 18.9, .55, rise=.05, fall=.12)
chime(land, 'A4', .75, -.2)
chime(17.75, 'D5', .72, 0)
chime(18.25, 'F#5', .8, .2)

hit = T['punch'] * B
s.put('punch', HAMMER, hit, .7, rate=1.1, length=.25, fade_out=.18, pan=.35)
s.put('punch', CRANK, hit, .75, pan=.35)
s.put('punch', box[0], hit, 1., pan=.2)
s.put('punch', CLAVE, hit, .45, rate=.8, pan=.35)
s.put('hits', wood[4], hit + 15 * FRAME, .22, rate=.55, pan=.35)

for k, b in enumerate((T['sheet'], T['sheet'] + .4167)):
    joint(b, .9, k=k)
end = T['sheetStop']
stop(end)
for late, w, g in ((4, 1, .32), (9, 2, .30), (18, 0, .30), (27, 3, .26)):
    s.put('hits', wood[w], end * B + late * FRAME, g, rate=.9, pan=.35)
chord('organ', organ, ['D3', 'A3', 'D4', 'F#4'], end, 24.2, .30, rise=.05, fall=.7)
chord('pedal', pedal, ['D2'], end, 24.2, .6, rise=.03, fall=.7)
chime(end, 'A4', .8, -.1)
chime(21.6667, 'F#5', .75, .15)
chime(T['fullStop'], 'D5', .95, .1)
s.note('chime', vibes, T['fullStop'] * B, 'D4', .5)
s.put('hits', CLAVE, T['fullStop'] * B, .16, rate=.7, pan=.4)


for k, v in s.bus.items():
    print(k, 'peak', round(float(np.abs(v).max()), 2), 'rms', round(float(np.sqrt((v[np.abs(v).max(1) > .003] ** 2).mean())), 3))
s.silence(18.96 * B, hit - .004)
os.makedirs(here / 'out', exist_ok=True)
s.mix(str(here / 'out' / 'score.wav'), {'rail': 1.15, 'horn': .42, 'organ': .26, 'pedal': .36, 'chime': .4, 'hits': .95, 'noise': .6, 'punch': 1.15}, room=.07, decay=.8, warmth=1.5)
