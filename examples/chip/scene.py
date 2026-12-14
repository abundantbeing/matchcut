import math
import os
import random

import bpy
import bmesh
import matchcut_studio as s

SHOT = s.shot('hero')
LENGTHS = {'hero': 216, 'pulse': 84, 'core': 72, 'inward': 72, 'run': 84}
FRAMES = LENGTHS[SHOT]
s.reset(size=(1280, 720), frames=FRAMES, samples=32)
s.dark_studio('#040506', 0.35)
rng = random.Random(7)

board = s.plastic('#0b0f0e', 0.55)
silicon = s.metal('#20232b', 0.12)
lidm = s.metal('#c8ccd2', 0.24, 0.7)
etch = s.metal('#8d9299', 0.45)
gold = s.metal('#e0b46a', 0.2)
ceramic = s.plastic('#b9a98f', 0.35)
trace = s.emission('#59d8ff', 0.0)

s.rounded_box((1.7, 1.7, 0.07), at=(0, 0, 0.035), bevel=0.012, material=board, name='board')
s.rounded_box((0.74, 0.74, 0.035), at=(0, 0, 0.088), bevel=0.004, material=silicon, name='die')


def strips(name, segments, width, z, material):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    for (x0, y0), (x1, y1) in segments:
        dx, dy = x1 - x0, y1 - y0
        length = math.hypot(dx, dy) or 1.0
        nx, ny = -dy / length * width / 2, dx / length * width / 2
        vs = [bm.verts.new((x0 + nx, y0 + ny, z)), bm.verts.new((x1 + nx, y1 + ny, z)), bm.verts.new((x1 - nx, y1 - ny, z)), bm.verts.new((x0 - nx, y0 - ny, z))]
        bm.faces.new(vs)
    bm.to_mesh(mesh)
    bm.free()
    o = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(material)
    return o


def rect(x0, y0, x1, y1):
    return [((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))]


def hatch(x0, y0, x1, y1, gap, across=False):
    out = []
    k = 0
    if across:
        x = x0 + gap
        while x < x1 - gap / 2:
            out.append(((x, y0), (x, y1)))
            x += gap
    else:
        y = y0 + gap
        while y < y1 - gap / 2:
            out.append(((x0, y), (x1, y)))
            y += gap
    return out


dim = s.emission('#2fa8d8', 0.0)
bright, fine, pads = [], [], []
cols, rows = 4, 2
gx0, gx1, gy0, gy1 = -0.32, 0.32, -0.02, 0.32
cw = (gx1 - gx0) / cols
ch = (gy1 - gy0) / rows
for c in range(cols):
    for r in range(rows):
        x0 = gx0 + c * cw + 0.012
        y0 = gy0 + r * ch + 0.012
        x1 = x0 + cw - 0.024
        y1 = y0 + ch - 0.024
        bright += rect(x0, y0, x1, y1)
        fine += hatch(x0, y0, x1, y1, 0.009, across=(c + r) % 2 == 0)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        bright += rect(cx - 0.018, cy - 0.018, cx + 0.018, cy + 0.018)
bright += rect(-0.32, -0.30, 0.32, -0.06)
fine += hatch(-0.32, -0.30, 0.32, -0.06, 0.006, across=True)
bright += [((-0.32, -0.18), (0.32, -0.18))]
for k in range(18):
    v = -0.33 + k * (0.66 / 17)
    for a, b in (((v, -0.355), (v, -0.345)), ((v, 0.345), (v, 0.355)), ((-0.355, v), (-0.345, v)), ((0.345, v), (0.355, v))):
        pads.append((a, b))
strips('cores', bright, 0.0032, 0.1063, trace)
strips('fabric', fine, 0.0012, 0.1062, dim)
strips('pads', pads, 0.012, 0.1062, dim)

energy = s.wave('#59d8ff', peak=26.0, base=0.06, width=0.025, spacing=0.42, center=(0, 0, 0.07))
lanes = random.Random(11)
routes = []
for side in range(4):
    for k in range(15):
        v = -0.3 + k * (0.6 / 14)
        out0 = 0.38
        bend = out0 + lanes.uniform(0.03, 0.12)
        turn = lanes.choice((-1, 1)) * lanes.uniform(0.04, 0.16)
        far = 0.83
        pts = [(out0, v), (bend, v), (bend + abs(turn), v + turn), (far, v + turn)]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            a0, a1 = (x0, y0), (x1, y1)
            for _ in range(side):
                a0, a1 = (-a0[1], a0[0]), (-a1[1], a1[0])
            routes.append((a0, a1))
traces = strips('routes', routes, 0.0035, 0.0703, energy)


for _ in range(70):
    a = rng.uniform(0, math.tau)
    r = rng.uniform(0.5, 0.78)
    x, y = r * math.cos(a), r * math.sin(a)
    if max(abs(x), abs(y)) < 0.48:
        continue
    turn = rng.random() < 0.5
    size = (0.05, 0.025, 0.018) if turn else (0.025, 0.05, 0.018)
    s.rounded_box(size, at=(x, y, 0.079), bevel=0.002, segments=2, material=ceramic, name='cap')
    for k in (-1, 1):
        ex = (k * 0.02, 0) if turn else (0, k * 0.02)
        s.rounded_box((0.012, 0.026, 0.02) if turn else (0.026, 0.012, 0.02), at=(x + ex[0], y + ex[1], 0.079), bevel=0.002, segments=2, material=gold, name='pad')

lid = s.rounded_box((1.12, 1.12, 0.05), at=(0, 0, 0.13), bevel=0.018, segments=8, material=lidm, name='lid')
mark = s.text('ARCA', size=0.17, extrude=0.0008, bevel=0.0, at=(0, 0.06, 0.1555), rotation=(0, 0, 0), material=etch)
model = s.text('A1  ·  3 nm', size=0.06, extrude=0.0008, bevel=0.0, at=(0, -0.12, 0.1555), rotation=(0, 0, 0), material=etch)
mark.parent = lid
model.parent = lid
mark.location = (0, 0.06, 0.0262)
model.location = (0, -0.12, 0.0262)

s.top_soft(target=(0, 0, 0.1), height=3.0, energy=60, size=(2.5, 2.5))
streak = s.area((-3, 1.6, 1.4), (0, 0, 0.1), (0.25, 5.0), 260, '#ffffff', 'streak')
cyan = s.area((0, 2.0, 0.4), (0, 0, 0.1), (2.0, 0.4), 30, '#59d8ff', 'kick')
s.only_lights([lid], [streak])

cam = s.camera(lens=50, fstop=2.2)
s.backdrop_glow((0, -4.0, 0.8), (0, 0, 0.2), 3.0, '#1c6a8c', 0.5, (6.0, 3.0), (0.4, 1.0))


def lift(t):
    return s.ease_in_out((t - 0.36) / 0.34)


def hero_path(t):
    a = s.ease_in_out(t / 0.45)
    b = s.ease_in_out((t - 0.42) / 0.58)
    push = s.mix((-1.15, -1.75, 1.15), (-0.62, -1.15, 0.72), a)
    ang = math.radians(-28.4 + 58.4 * b)
    rad = 1.31 + 0.32 * b
    swing = (rad * math.sin(ang), -rad * math.cos(ang), 0.72 + 0.18 * b)
    pos = push.lerp(s.mix(swing, swing, 0), b)
    look = s.mix((0, 0, 0.14), (0, 0.04, 0.27), b)
    lens = 55 - 17 * b
    return pos, look, lens


def hero_focus(t):
    b = s.ease_in_out((t - 0.42) / 0.58)
    return s.mix((-0.1, -0.05, 0.16), (0, -0.05, 0.2), b)


def keyed(socket, fn):
    for f in range(1, FRAMES + 1):
        t = (f - 1) / (FRAMES - 1)
        socket.default_value = fn(t)
        socket.keyframe_insert('default_value', frame=f)


core_glow = trace.node_tree.nodes['Emission'].inputs['Strength']
fabric_glow = dim.node_tree.nodes['Emission'].inputs['Strength']
radius = s.wave_radius(energy)


def lid_off():
    for o in (lid, mark, model):
        o.hide_render = True


if SHOT == 'hero':
    traces.hide_render = True
    s.shoot(cam, hero_path, focus=hero_focus)
    s.animate(lid, lambda t: {'location': (0, 0.22 * lift(t), 0.13 + 0.5 * lift(t)), 'rotation_euler': (math.radians(-22) * lift(t), 0, math.radians(8) * lift(t))})
    s.animate(streak, lambda t: {'location': (-3 + 6 * s.ease_in_out(t / 0.45), 1.6, 1.4)})
    keyed(core_glow, lambda t: 12.0 * s.ease_out((t - 0.5) / 0.25))
    keyed(fabric_glow, lambda t: 2.5 * s.ease_out((t - 0.42) / 0.3))
    keyed(radius, lambda t: 0.3 + 1.2 * s.ease_out((t - 0.5) / 0.5))
elif SHOT == 'pulse':
    cam.data.dof.aperture_fstop = 4.0
    s.shoot(cam, lambda t: (s.mix((0.36, -1.12, 0.5), (0.5, -1.02, 0.42), s.ease_out(t)), s.mix((0.42, -0.56, 0.07), (0.52, -0.5, 0.07), s.ease_out(t)), 42), focus=lambda t: s.mix((0.42, -0.56, 0.07), (0.52, -0.5, 0.07), s.ease_out(t)))
    s.animate(streak, lambda t: {'location': (-3 + 6 * s.ease_in_out(t), 1.6, 1.4)})
    keyed(core_glow, lambda t: 0.0)
    keyed(fabric_glow, lambda t: 0.0)
    keyed(radius, lambda t: 0.25 + 1.5 * t)
elif SHOT == 'core':
    lid_off()
    cam.data.dof.aperture_fstop = 2.8
    s.shoot(cam, lambda t: (s.mix((-0.34, -0.12, 0.34), (0.1, -0.06, 0.3), s.ease_in_out(t)), s.mix((-0.13, 0.2, 0.1), (0.02, 0.24, 0.1), s.ease_in_out(t)), 70), focus=lambda t: s.mix((-0.13, 0.2, 0.1063), (0.02, 0.24, 0.1063), s.ease_in_out(t)))
    keyed(core_glow, lambda t: 2.2 + 1.6 * math.sin(t * math.pi))
    keyed(fabric_glow, lambda t: 0.5)
    keyed(radius, lambda t: 0.2 + 0.9 * t)
elif SHOT == 'inward':
    lid_off()
    cam.data.dof.aperture_fstop = 8.0

    def top(t):
        a = math.radians(-18 + 36 * s.ease_in_out(t))
        h = 2.35 - 0.35 * s.ease_in_out(t)
        return (0.02 * math.sin(a), -0.02 * math.cos(a), h), (0, 0, 0.08), 50

    s.shoot(cam, top)
    s.animate(cam, lambda t: {'rotation_euler': (0, 0, math.radians(-18 + 36 * s.ease_in_out(t)))})
    keyed(core_glow, lambda t: 6.0 + 8.0 * s.ease_in_out(t))
    keyed(fabric_glow, lambda t: 2.5)
    keyed(radius, lambda t: 1.3 - 1.2 * t)
elif SHOT == 'run':
    lid_off()
    cam.data.dof.aperture_fstop = 4.0

    def run(t):
        a = s.ease_in_out(min(1.0, t / 0.62))
        b = s.ease_in_out((t - 0.55) / 0.45)
        skim = s.mix((-0.95, -0.82, 0.19), (0.2, 0.28, 0.2), a)
        rise = s.mix(skim, (0.55, -1.25, 1.05), b)
        look = s.mix(s.mix((-0.2, -0.1, 0.09), (0.6, 0.9, 0.1), a), (0, 0, 0.1), b)
        return rise, look, 28 + 14 * b

    s.shoot(cam, run, focus=lambda t: s.mix((-0.2, -0.1, 0.09), (0, 0, 0.1), s.ease_in_out(t)))
    keyed(core_glow, lambda t: 12.0)
    keyed(fabric_glow, lambda t: 2.5)
    keyed(radius, lambda t: 0.2 + 2.4 * t)
s.render(os.environ.get('MATCHCUT_OUT', f'plates/{SHOT}'))
