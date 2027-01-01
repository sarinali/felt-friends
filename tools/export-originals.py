"""Extract the current apple and onion from the full character collection."""
from pathlib import Path
import math
import bpy
from mathutils import Quaternion

root = Path(__file__).resolve().parents[1]
for name, slug in [('Apple', 'wool0'), ('Onion', 'wool1')]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with bpy.data.libraries.load(str(root / 'Felt Friends.blend')) as (src, dst):
        assert name in src.collections
        dst.collections = [name]
    collection = dst.collections[0]
    scene = bpy.context.scene
    scene.collection.children.link(collection)
    obj = collection.objects[name]
    obj.location = collection.instance_offset = (0, 0, 0)
    bpy.context.view_layer.update()
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.overlay.show_overlays = False
            space.shading.color_type = 'VERTEX'
            view = space.region_3d
            view.view_rotation = Quaternion((1, 0, 0), math.pi/2)
            view.view_location = (0, 0, obj.dimensions.z / 2)
            view.view_distance = max(obj.dimensions) * 1.8
            view.view_perspective = 'ORTHO'
    bpy.data.texts.new('Credits').from_string((root / 'CREDITS.md').read_text())
    bpy.context.preferences.filepaths.save_version = 0
    target = root / 'sources' / (slug + '.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(target), use_scripts=False)
    objects = bpy.context.scene.objects
    assert {o.name for o in objects} == {name, *(name+' '+part for part in ('Eyes','Smile','Limbs','Wool'))}
    assert len(objects[name+' Wool'].data.curves) > 0
    print(name, [o.name for o in objects], target.stat().st_size)
