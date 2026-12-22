import math
import os

import bpy
from mathutils import Vector


def _env_size(size):
    raw = os.environ.get('MATCHCUT_SIZE')
    if not raw:
        return size
    w, h = raw.lower().split('x')
    return int(w), int(h)


def reset(size=(1920, 1080), fps=24, frames=192, samples=48):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    w, h = _env_size(size)
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.resolution_percentage = 100
    sc.render.fps = fps
    sc.frame_start = 1
    sc.frame_end = frames
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = int(os.environ.get('MATCHCUT_SAMPLES', samples))
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.use_denoising = bool(sc.cycles.denoiser)
    if not sc.cycles.use_denoising:
        print('matchcut: Cycles has no default denoiser. Rendering without denoising; raise --samples for cleaner plates.')
    sc.cycles.max_bounces = 16
    sc.cycles.transmission_bounces = 16
    sc.cycles.glossy_bounces = 8
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 0.5
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_depth = '8'
    world = bpy.data.worlds.new('world')
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
    return sc


def _principled(name, **inputs):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    for key, value in inputs.items():
        b.inputs[key].default_value = value
    return m


def rgb(hex_color):
    h = hex_color.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


def glass(tint='#f4f8f6', roughness=0.02, ior=1.5):
    return _principled('glass', **{'Base Color': rgb(tint), 'Roughness': roughness, 'Transmission Weight': 1.0, 'IOR': ior})


def liquid(color='#ff8a2a', density=6.0, ior=1.33):
    m = _principled('liquid', **{'Base Color': (1, 1, 1, 1), 'Roughness': 0.0, 'Transmission Weight': 1.0, 'IOR': ior})
    nt = m.node_tree
    va = nt.nodes.new('ShaderNodeVolumeAbsorption')
    va.inputs['Color'].default_value = rgb(color)
    va.inputs['Density'].default_value = density
    nt.links.new(va.outputs['Volume'], nt.nodes['Material Output'].inputs['Volume'])
    return m


def metal(color='#d9b27a', roughness=0.22, anisotropy=0.0):
    return _principled('metal', **{'Base Color': rgb(color), 'Metallic': 1.0, 'Roughness': roughness, 'Anisotropic': anisotropy})


def plastic(color='#202226', roughness=0.4, coat=0.0):
    return _principled('plastic', **{'Base Color': rgb(color), 'Roughness': roughness, 'Coat Weight': coat})


def floor(color='#060605', roughness=0.28):
    return _principled('floor', **{'Base Color': rgb(color), 'Roughness': roughness})


def emission(color='#ffffff', strength=4.0):
    m = bpy.data.materials.new('emission')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = rgb(color)
    em.inputs['Strength'].default_value = strength
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def wave(color='#59d8ff', peak=30.0, base=0.12, width=0.03, spacing=0.4, center=(0, 0, 0)):
    m = bpy.data.materials.new('wave')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = rgb(color)
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    offset = nt.nodes.new('ShaderNodeVectorMath')
    offset.operation = 'SUBTRACT'
    offset.inputs[1].default_value = center
    length = nt.nodes.new('ShaderNodeVectorMath')
    length.operation = 'LENGTH'
    radius = nt.nodes.new('ShaderNodeValue')
    radius.name = 'radius'
    radius.outputs[0].default_value = 0.0

    def op(kind, a, b=None, value=None):
        n = nt.nodes.new('ShaderNodeMath')
        n.operation = kind
        nt.links.new(a, n.inputs[0])
        if b is not None:
            nt.links.new(b, n.inputs[1])
        elif value is not None:
            n.inputs[1].default_value = value
        return n.outputs[0]

    nt.links.new(geo.outputs['Position'], offset.inputs[0])
    nt.links.new(offset.outputs['Vector'], length.inputs[0])
    d = op('SUBTRACT', length.outputs['Value'], radius.outputs[0])
    d = op('DIVIDE', d, value=spacing)
    d = op('ADD', d, value=0.5)
    d = op('FRACT', d)
    d = op('SUBTRACT', d, value=0.5)
    d = op('MULTIPLY', d, value=spacing / width)
    d = op('MULTIPLY', d, d)
    d = op('MULTIPLY', d, value=-1.0)
    d = op('EXPONENT', d)
    d = op('MULTIPLY', d, value=peak)
    d = op('ADD', d, value=base)
    nt.links.new(d, em.inputs['Strength'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def wave_radius(material):
    return material.node_tree.nodes['radius'].outputs[0]


def glow(color='#ff8a2a', strength=1.2, falloff=(0.25, 1.0), scale=(1.6, 2.2)):
    m = bpy.data.materials.new('glow')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale[0], scale[1], 1)
    gr = nt.nodes.new('ShaderNodeTexGradient')
    gr.gradient_type = 'SPHERICAL'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'EASE'
    ramp.color_ramp.elements[0].color = (0, 0, 0, 1)
    ramp.color_ramp.elements[0].position = falloff[0]
    ramp.color_ramp.elements[1].color = rgb(color)
    ramp.color_ramp.elements[1].position = falloff[1]
    em.inputs['Strength'].default_value = strength
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], gr.inputs['Vector'])
    nt.links.new(gr.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m


def _finish(o, material, smooth=True):
    if material is not None:
        o.data.materials.append(material)
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def rounded_box(size, at=(0, 0, 0), bevel=0.02, segments=6, material=None, name='box'):
    bpy.ops.mesh.primitive_cube_add(location=at)
    o = bpy.context.object
    o.name = name
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = segments
        b.limit_method = 'NONE'
        b.harden_normals = False
    return _finish(o, material)


def cylinder(radius, depth, at=(0, 0, 0), bevel=0.0, material=None, vertices=128, name='cylinder', rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=at, vertices=vertices, rotation=rotation)
    o = bpy.context.object
    o.name = name
    if bevel > 0:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = 4
        b.limit_method = 'ANGLE'
    return _finish(o, material)


def plane(size, at=(0, 0, 0), rotation=(0, 0, 0), material=None, name='plane', camera_visible=True):
    bpy.ops.mesh.primitive_plane_add(size=1, location=at, rotation=rotation)
    o = bpy.context.object
    o.name = name
    o.scale = (size[0], size[1], 1)
    o.visible_camera = camera_visible
    return _finish(o, material, smooth=False)


def text(body, font=None, size=0.2, extrude=0.01, bevel=0.002, at=(0, 0, 0), rotation=(math.pi / 2, 0, 0), material=None, align='CENTER'):
    bpy.ops.object.text_add(location=at, rotation=rotation)
    o = bpy.context.object
    o.data.body = body
    if font:
        o.data.font = bpy.data.fonts.load(font)
    o.data.size = size
    o.data.extrude = extrude
    o.data.bevel_depth = bevel
    o.data.align_x = align
    o.data.align_y = 'CENTER'
    if material is not None:
        o.data.materials.append(material)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH')
    return bpy.context.object


def look_at(o, target):
    d = Vector(target) - o.location
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def area(at, target=(0, 0, 0), size=(1, 1), energy=50, color='#ffffff', name='light', camera_visible=False):
    bpy.ops.object.light_add(type='AREA', location=at)
    o = bpy.context.object
    o.name = name
    o.data.shape = 'RECTANGLE'
    o.data.size = size[0]
    o.data.size_y = size[1]
    o.data.energy = energy
    o.data.color = rgb(color)[:3]
    o.visible_camera = camera_visible
    o.visible_transmission = False
    look_at(o, target)
    return o


def dark_studio(ground='#060605', roughness=0.28, size=40):
    return plane((size, size), material=floor(ground, roughness), name='ground')


def rim_pair(target=(0, 0, 0.4), spread=1.4, depth=0.9, height=0.6, energy=40, color='#fff2e2', length=2.0):
    t = Vector(target)
    return [area((t.x + s * spread, t.y + depth, height), target, (0.1, length), energy, color, f'rim{s}') for s in (-1, 1)]


def top_soft(target=(0, 0, 0.4), height=2.4, energy=14, color='#fff8ee', size=(1.2, 0.6)):
    t = Vector(target)
    return area((t.x, t.y + 0.2, height), target, size, energy, color, 'top')


def reflector(at, target=(0, 0, 0.4), size=(1.5, 1.0), strength=2.0, color='#ffffff'):
    p = plane(size, at=at, material=emission(color, strength), name='reflector', camera_visible=False)
    p.visible_transmission = False
    look_at(p, target)
    p.rotation_euler.rotate_axis('X', math.pi)
    return p


def backdrop_glow(camera_at, subject=(0, 0, 0.5), distance=3.2, color='#ff8a2a', strength=1.2, size=(5.0, 3.6), falloff=(0.25, 1.0)):
    c = Vector(camera_at)
    s = Vector(subject)
    d = s - c
    k = (s.y + distance - c.y) / d.y if abs(d.y) > 1e-6 else 1.0
    at = c + d * k
    card = plane(size, at=(at.x, at.y, at.z), rotation=(math.pi / 2, 0, 0), material=glow(color, strength, falloff), name='glow')
    card.visible_diffuse = False
    return card


def only_lights(objects, sources):
    group = bpy.data.collections.new('lit')
    for o in objects:
        group.objects.link(o)
    for src in sources:
        src.light_linking.receiver_collection = group
    return group


def camera(lens=85, fstop=4.0, name='camera'):
    bpy.ops.object.camera_add()
    cam = bpy.context.object
    cam.name = name
    cam.data.lens = lens
    cam.data.sensor_width = 36
    cam.data.dof.use_dof = fstop is not None
    if fstop is not None:
        cam.data.dof.aperture_fstop = fstop
    bpy.context.scene.camera = cam
    return cam


def ease_in_out(t):
    t = min(1.0, max(0.0, t))
    return 4 * t * t * t if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def ease_out(t):
    t = min(1.0, max(0.0, t))
    return 1 - (1 - t) ** 3


def linear(t):
    return min(1.0, max(0.0, t))


def mix(a, b, t):
    return Vector(a).lerp(Vector(b), t)


def shoot(cam, path, frames=None, focus=None):
    sc = bpy.context.scene
    first = sc.frame_start
    last = sc.frame_end if frames is None else first + frames - 1
    for f in range(first, last + 1):
        t = 0.0 if last == first else (f - first) / (last - first)
        pos, target, lens = path(t)
        cam.location = Vector(pos)
        look_at(cam, target)
        cam.data.lens = lens
        if cam.data.dof.use_dof:
            cam.data.dof.focus_distance = (Vector(focus(t) if focus else target) - Vector(pos)).length
            cam.data.dof.keyframe_insert('focus_distance', frame=f)
        cam.keyframe_insert('location', frame=f)
        cam.keyframe_insert('rotation_euler', frame=f)
        cam.data.keyframe_insert('lens', frame=f)


def animate(o, fn, frames=None):
    sc = bpy.context.scene
    first = sc.frame_start
    last = sc.frame_end if frames is None else first + frames - 1
    for f in range(first, last + 1):
        t = 0.0 if last == first else (f - first) / (last - first)
        for prop, value in fn(t).items():
            setattr(o, prop, value)
            o.keyframe_insert(prop, frame=f)


def orbit(center, radius, height, start, end, ease=ease_in_out):
    c = Vector(center)

    def at(t):
        a = math.radians(start + (end - start) * ease(t))
        return (c.x + radius * math.sin(a), c.y - radius * math.cos(a), height)

    return at


def shot(default):
    return os.environ.get('MATCHCUT_SHOT', default)


def frames_from_env(default):
    raw = os.environ.get('MATCHCUT_FRAMES')
    if not raw:
        return default
    if '-' in raw:
        a, b = raw.split('-')
        return int(a), int(b)
    k = int(raw)
    return k, k


def render(out_dir):
    sc = bpy.context.scene
    os.makedirs(out_dir, exist_ok=True)
    first, last = frames_from_env((sc.frame_start, sc.frame_end))
    only = os.environ.get('MATCHCUT_ONLY')
    picks = [int(x) for x in only.split(',')] if only else range(first, last + 1)
    for f in picks:
        target = os.path.join(out_dir, f'{f:04d}.png')
        if os.path.exists(target) and not os.environ.get('MATCHCUT_FORCE'):
            continue
        sc.frame_set(f)
        sc.render.filepath = target
        bpy.ops.render.render(write_still=True)
