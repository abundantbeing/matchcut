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
    sc.cycles.use_denoising = True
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
