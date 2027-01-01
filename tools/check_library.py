"""Reopen the generated library without running embedded scripts."""

from pathlib import Path
import sys
import bpy
from asset_library import CATALOGS
from model_credits import models, credit_text

path = Path(sys.argv[1])
bpy.ops.wm.open_mainfile(filepath=str(path.resolve()), use_scripts=False)
expected = {r["name"] for r in models}
users = bpy.data.collections["Felt Friends"]
if {c.name for c in users.children} != expected:
    raise ValueError("Blender character list differs from credits")
assets = [c for c in bpy.data.collections if c.asset_data]
if {c.name for c in assets} != expected | {"Felt Friends"}:
    raise ValueError("Missing or unexpected collection assets")
if bpy.data.texts["Credits"].as_string().strip() != credit_text().strip():
    raise ValueError("Embedded credits differ from release credits")
if bpy.utils.blend_paths(absolute=True):
    raise ValueError("External dependencies in the Blender file")
for c in assets:
    if not c.asset_data.author or c.asset_data.catalog_id not in CATALOGS.values():
        raise ValueError("Missing asset metadata: " + c.name)
    if not c.preview or min(c.preview.image_size) < 1:
        raise ValueError("Missing preview: " + c.name)
    if c != users and (
        len(c.objects) < 5 or not any(o.type == "CURVES" for o in c.objects)
    ):
        raise ValueError("Incomplete character: " + c.name)
print(
    f"Validated {len(assets)} Blender assets, previews, catalog assignments and credits."
)
