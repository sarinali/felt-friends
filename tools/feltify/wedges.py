"""Build rounded felt wedges in Blender and export their matching viewer meshes."""
from pathlib import Path
import sys

import bpy
import numpy as np

from felting import export, rebuild

ROOT = Path(__file__).resolve().parents[2] / 'sources'
# Radius, half-angle, half-thickness (mm, degrees, mm)
SHAPES = {'guava': (73, 37, 12), 'orange-slice': (73, 40, 11),
          'grapefruit-slice': (76, 39, 12)}


def build(slug):
    radius, angle, depth = SHAPES[slug]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    # The tip points up. Round the corners before adding fine wool texture.
    a = np.linspace(-np.radians(angle), np.radians(angle), 65)
    outline = [(0, radius/2)] + list(zip(radius*np.sin(a), radius*(.5-np.cos(a))))
    n = len(outline)
    points = [(x*.001, d*.001, z*.001) for d in (-depth, depth) for x,z in outline]
    faces = [list(range(n)), list(reversed(range(n, 2*n)))]
    for i in range(n):
        j = (i+1) % n
        faces.append((i, i+n, j+n, j))
    mesh = bpy.data.meshes.new(slug)
    mesh.from_pydata(points, [], faces)
    obj = bpy.data.objects.new(slug, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj['wool_scale'] = .69
    bevel = obj.modifiers.new('Rolled edges', 'BEVEL')
    bevel.width = .003
    bevel.segments = 5
    bevel.angle_limit = .25
    bpy.ops.object.modifier_apply(modifier=bevel.name)
    dye = rebuild(obj, 915, .0006)
    mesh = obj.data
    p = np.array([v.co[:] for v in mesh.vertices])*1000
    x, y, z = p.T
    h = radius/2-z
    r = np.hypot(x,h)
    theta = np.arctan2(x,h)
    rng = np.random.default_rng(51)
    grain = rng.normal(1, .055, len(r))
    if slug == 'guava':
        dye[:] = (grain+.09*np.sin(r*.64))[:,None]*[.92,.102,.13]
        for ring, count in [(19,4),(26,6),(47,10),(53,12)]:
            for a in np.linspace(-.52,.52,count):
                u = x*np.cos(a)-h*np.sin(a)
                v = r-ring-rng.uniform(-1.8,1.8)
                seed = (u/1.05)**2+(v/1.9)**2 < 1
                dye[seed] = [.99,.64,.28]
                y[seed] += np.sign(y[seed])*.32
        dye[r>radius-12] = [.98,.44,.24]
        dye[r>radius-8] = [.86,.76,.27]
        dye[r>radius-4] = [.17,.39,.012]
    else:
        orange = slug == 'orange-slice'
        flesh = [1,.235,.009] if orange else [.94,.045,.038]
        peel = [.93,.125,.003] if orange else [.95,.24,.025]
        segments = 3 if orange else 4
        phase = (theta/np.radians(angle)+1)*segments*np.pi/2
        seam = np.abs(np.sin(phase+.03*np.sin(r*.32)))*r/segments
        dye[:] = (grain+.085*np.sin(theta*133+r*.16))[:,None]*flesh
        dye[(seam<1.45)|(r<7)|(r>radius-9)] = [.98,.76,.42]
        y -= np.sign(y)*.58*np.exp(-(seam/1.7)**2)
        dye[r>radius-4.5] = peel
    dye = dye.clip(0,1)
    mesh.vertices.foreach_set('co', (p*.001).astype('f').ravel())
    mesh.color_attributes['Pigment'].data.foreach_set(
        'color', np.column_stack((dye,np.ones(len(dye)))).astype('f').ravel())
    mesh.update()
    export(obj, dye, ROOT/(slug+'.bin'), 915, .87)
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.color = (.12,.12,.12)
    for position, power in [((-.14,-.15,.18),2.4), ((.17,-.1,.05),1.2), ((0,.1,.16),2)]:
        bpy.ops.object.light_add(type='AREA', location=position)
        lamp = bpy.context.object
        lamp.rotation_euler = (-lamp.location).to_track_quat('-Z','Y').to_euler()
        lamp.data.energy = power
        lamp.data.size = .15
    bpy.ops.object.camera_add(location=(.09,-.21,.065))
    scene.camera = bpy.context.object
    scene.camera.data.clip_start = .001
    scene.camera.rotation_euler = (-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.resolution_x = scene.render.resolution_y = 1024
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.clip_start = .001
            area.spaces.active.region_3d.view_perspective = 'CAMERA'
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/(slug+'.blend')))


if __name__ == '__main__':
    for name in sys.argv[1:] or SHAPES:
        build(name)
