import os
from math import pi

import bpy
import matchcut_studio as studio

FRAMES = 160
RADIUS = 0.45
studio.reset(size=(960, 540), fps=60, frames=FRAMES, samples=24)
studio.dark_studio('#fbe9bf', 0.67)
studio.plane((20, 10), (0, 3, 4), (pi / 2, 0, 0), studio.emission('#fbe9bf', 0.74))
blue = studio.plastic('#153ea9', 0.24)
ivory = studio.plastic('#fff7d9', 0.36)
steel = studio.metal('#d6d2c2', 0.29)


def travel(frame, start, end):
    u = studio.linear((frame - start) / (end - start))
    return u * u * (3 - 2 * u)


def position(t):
    frame = t * (FRAMES - 1) + 352
    lift = travel(frame, 327, 375) - travel(frame, 436, 476)
    return {'location': (0, 0, RADIUS + 1.225 * lift)}


grip = bpy.data.objects.new('Palm grip', None)
bpy.context.collection.objects.link(grip)
for side in (-1, 1):
    y = side * 0.575
    studio.rounded_box((0.69, 0.145, 1.32), (0, y, 0.36), 0.07, material=blue).parent = grip
    studio.cylinder(0.25, 0.05, (0, y * 1.14, 0), 0.02, steel, rotation=(pi / 2, 0, 0)).parent = grip
    studio.cylinder(0.145, 0.03, (0, y * 1.21, 0), 0.01, blue, rotation=(pi / 2, 0, 0)).parent = grip
studio.rounded_box((0.9, 1.3, 0.34), (0, 0, 0.67), 0.095, material=blue).parent = grip
studio.rounded_box((0.95, 1.35, 0.26), (0, 0, 0.93), 0.12, material=ivory).parent = grip
release = studio.rounded_box((0.20, 0.05, 0.124), bevel=0.024, material=studio.plastic('#ffcf28', 0.33))
release.parent = grip
studio.animate(release, lambda t: {'location': (0.15 * travel(352 + (FRAMES - 1) * t, 472, 480) - 0.075, -0.65, 0.43)})
studio.animate(grip, position)


def drum(name, color, start, phase):
    spindle = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(spindle)
    material = studio.plastic(color, 0.68)
    studio.cylinder(RADIUS, 0.96, bevel=0.022, material=material, rotation=(pi / 2, 0, 0)).parent = spindle
    for side in (-1, 1):
        studio.cylinder(0.36, 0.025, (0, side * 0.48, 0), 0.01, ivory, rotation=(pi / 2, 0, 0)).parent = spindle
        studio.cylinder(0.24, 0.015, (0, side * 0.50, 0), 0.005, material, rotation=(pi / 2, 0, 0)).parent = spindle
        studio.cylinder(0.04, 0.01, (0, side * 0.51, 0.16), 0.003, steel, rotation=(pi / 2, 0, 0)).parent = spindle

    def pose(t):
        x = start - 5.725 * travel(352 + (FRAMES - 1) * t, 374, 442)
        return {'location': (x, 0, RADIUS), 'rotation_euler': (0, phase + x / RADIUS, 0)}

    studio.animate(spindle, pose)


drum('Poppy', '#ef3426', 0, 0.99)
drum('Current', '#1934b5', 5.725, 0)
studio.area((-2.8, -3, 4), size=(3, 3), energy=330, color='#fff4e7')
studio.area((1, 2, 2.7), size=(2.2, 1.6), energy=120)
camera = studio.camera(fstop=None)
studio.shoot(camera, lambda t: ((-0.9 + 1.8 * t, -7, 2.4), (0, 0, 1.23), 38 + 2 * t))
studio.render(os.environ.get('MATCHCUT_OUT', 'plates/swap'))
