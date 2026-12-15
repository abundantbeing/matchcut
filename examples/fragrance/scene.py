import math
import os

import matchcut_studio as s

SHOT = s.shot('hero')
LENGTHS = {'hero': 216, 'silhouette': 84, 'glide': 72, 'ember': 72}
FRAMES = LENGTHS[SHOT]
s.reset(size=(1280, 720), frames=FRAMES, samples=32)
s.dark_studio('#030302', 0.3)

glass = s.glass('#f6f8f7', 0.015)
juice = s.liquid('#ff7a1a', 5.0)
gold = s.metal('#e3b672', 0.16)

bottle = s.cylinder(0.33, 0.80, at=(0, 0, 0.40), bevel=0.04, material=glass, name='bottle')
bottle.scale = (1.0, 0.52, 1.0)
inner = s.cylinder(0.285, 0.56, at=(0, 0, 0.34), bevel=0.03, material=juice, name='juice')
inner.scale = (1.0, 0.44, 1.0)
neck = s.cylinder(0.07, 0.10, at=(0, 0, 0.84), material=glass, name='neck')
cap = s.cylinder(0.13, 0.24, at=(0, 0, 0.98), bevel=0.012, material=gold, name='cap')
collar = s.cylinder(0.135, 0.012, at=(0, 0, 0.865), material=gold, name='collar')

rims = s.rim_pair(target=(0, 0, 0.5), spread=1.3, depth=0.7, height=0.7, energy=36, color='#fff1dc', length=2.2)
s.top_soft(target=(0, 0, 0.9), height=2.6, energy=10)
back = s.area((0, 1.6, 0.25), (0, 0, 0.45), (1.2, 0.5), 30, '#ff9a3c', 'back')
cards = [
    s.reflector((-1.5, -1.2, 1.0), (0, 0, 0.95), (1.6, 0.9), 1.8, '#fff3e0'),
    s.reflector((1.5, -0.8, 1.1), (0, 0, 0.95), (1.2, 0.6), 1.2, '#ffe0b8'),
]
sweep = s.reflector((-2.4, -1.0, 1.0), (0, 0, 0.95), (0.35, 1.6), 6.0, '#fff6ea')
s.only_lights([bottle, inner, neck, cap, collar], rims + cards + [back, sweep])

cam = s.camera(lens=85, fstop=2.8)
s.backdrop_glow((0, -4.2, 0.6), (0, 0, 0.55), 3.4, '#ff7a1a', 0.45, (4.0, 2.6), (0.42, 1.0))


def path(t):
    a = s.ease_in_out(min(1.0, t / 0.55))
    b = s.ease_in_out(max(0.0, (t - 0.45) / 0.55))
    macro = s.mix((0.75, -2.0, 1.02), (0.3, -2.45, 0.86), a)
    hero = s.orbit((0, 0, 0.5), 4.4, 0.7, 22, -8)(b)
    pos = macro.lerp(s.mix(hero, hero, 0), b)
    look = s.mix(s.mix((0, 0, 0.92), (0, 0, 0.82), a), (0, 0, 0.6), b)
    lens = 90 + (60 - 90) * b
    return pos, look, lens


def focus(t):
    a = s.ease_in_out(min(1.0, t / 0.55))
    b = s.ease_in_out(max(0.0, (t - 0.45) / 0.55))
    return s.mix(s.mix((0, -0.13, 0.98), (0, -0.16, 0.8), a), (0, -0.15, 0.55), b)


s.shoot(cam, path, focus=focus)


def sweeping(t):
    k = s.ease_in_out(t / 0.42)
    x = -2.4 + 4.8 * k
    return {'location': (x, -1.0, 1.0)}


s.animate(sweep, sweeping)
for f in range(1, FRAMES + 1):
    t = (f - 1) / (FRAMES - 1)
    x = -2.4 + 4.8 * s.ease_in_out(t / 0.42)
    sweep.location = (x, -1.0, 1.0)
    s.look_at(sweep, (0, 0, 0.95))
    sweep.rotation_euler.rotate_axis('X', 3.141592653589793)
    sweep.keyframe_insert('rotation_euler', frame=f)
s.render(os.environ.get('MATCHCUT_OUT', 'plates/amber'))
