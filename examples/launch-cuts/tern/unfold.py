import os
from math import radians

import bpy
import matchcut_studio as studio

FRAMES = 150
studio.reset(size=(960, 540), fps=60, frames=FRAMES, samples=24)
studio.dark_studio('#875538', 0.65)
hide = studio.plastic('#24343f', 0.65)
edge = studio.plastic('#b64621', 0.47)
suede = studio.plastic('#e46d31', 0.83)
brass = studio.metal('#f8c369', 0.28)
studio.rounded_box((2.12, 1.32, 0.033), (0, 0, 0.017), 0.012, material=hide)
studio.rounded_box((2.08, 1.28, 0.007), (0, 0, 0.036), 0.003, material=suede)


def fold(name, width, x, y, heading, release, flat):
    pivot = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(pivot)
    pivot.location = (x, y, 0.017)
    layers = [(hide, 0, 0.033), (edge, 0.016, 0.008), (suede, 0.021, 0.006)]
    for i, (material, z, thickness) in enumerate(layers):
        panel = studio.rounded_box((width - i * 0.01, 0.328 - i * 0.008, thickness), (0, 0.172, z),
                                   thickness / 3, material=material)
        panel.parent = pivot
    for side in (-1, 1):
        for face in (-1, 1):
            stud = studio.cylinder(0.041, 0.008, (side * (width / 2 - 0.08), 0.234, face * 0.024),
                                   bevel=0.003, material=brass)
            stud.parent = pivot

    def pose(progress):
        seconds = progress * (FRAMES - 1) / 60
        u = studio.linear((seconds - release) / (flat - release))
        angle = radians(90) * (1 - u * u * (3 - 2 * u))
        return {'rotation_euler': (angle, 0, radians(heading))}

    studio.animate(pivot, pose)


fold('Left', 1.31, -1.06, 0, 90, 0, 1.06)
fold('Right', 1.31, 1.06, 0, -90, 0.625, 1.685)
fold('Back', 2.20, 0, 0.66, 0, 0.69, 1.875)
fold('Front', 2.20, 0, -0.66, 180, 0.02, 1.875)
studio.area((-2.5, -1.8, 4), size=(3.5, 2), energy=280, color='#ffe4c5')
studio.area((2, 2, 3), size=(2, 3), energy=160)
camera = studio.camera(fstop=None)
studio.shoot(camera, lambda t: ((0.15 - t * 0.35, -0.4 - t, 5.5), (0, 0, 0.02), 40 - 3 * t))
studio.render(os.environ.get('MATCHCUT_OUT', 'plates/unfold'))
