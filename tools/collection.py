"""Run from felt with .venv/bin/python tools/collection.py."""

import bpy, numpy as np, json, subprocess, tempfile, sys
from pathlib import Path
from mathutils import Quaternion

root = Path(__file__).resolve().parents[1]
from asset_library import CATALOGS, VEGETABLES, thumbnail, set_preview, finish_library

images = []
out = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else root / "Felt Friends.blend"
if len(sys.argv) > 1:
    pose = Path(sys.argv[1])
    aligned = pose.parent / "aligned"
else:
    temp = tempfile.TemporaryDirectory()
    pose = Path(temp.name) / "poses.json"
    aligned = pose.parent / "aligned"
    aligned.mkdir()
    subprocess.run(
        ["node", str(root / "tools/collection.mjs"), str(pose), str(aligned)],
        check=True,
    )
catalog = json.loads(pose.read_text())
rows = (len(catalog) + 9) // 10
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (0.65, 0.65, 0.65)


def collection(name, parent):
    c = bpy.data.collections.new(name)
    parent.children.link(c)
    return c


all_friends = collection("Felt Friends", scene.collection)
all_friends.asset_mark()


def mat(name, color, rough, channel=None):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    b = nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = m.diffuse_color
    b.inputs["Roughness"].default_value = rough
    if channel:
        attr = nodes.new("ShaderNodeAttribute")
        attr.attribute_name = channel
        attr.location = (-520, 220)
        m.node_tree.links.new(attr.outputs["Color"], b.inputs["Base Color"])
        b.inputs["Sheen Weight"].default_value = 0.16
    return m


ink = {
    k: mat(k, (0.009, 0.005, 0.007), 0.29 if k == "Eyes" else 0.87)
    for k in ("Eyes", "Smile", "Limbs")
}


def xyz(p):
    return np.ascontiguousarray(p[:, [0, 2, 1]] * [1, -1, 1], dtype="f")


def make_mesh(name, p, t):
    m = bpy.data.meshes.new(name)
    m.vertices.add(len(p))
    m.vertices.foreach_set("co", xyz(p).ravel())
    m.loops.add(t.size)
    m.loops.foreach_set("vertex_index", np.asarray(t, "i").ravel())
    m.polygons.add(t.size // 3)
    m.polygons.foreach_set("loop_start", np.arange(0, t.size, 3, dtype="i"))
    m.polygons.foreach_set("use_smooth", np.ones(t.size // 3, dtype=bool))
    m.update(calc_edges=True)
    return m


def put(a, k, x):
    a.data.foreach_set(k, np.ascontiguousarray(x, dtype="f").ravel())


def build(i, row):
    name = row["name"]
    c = collection(name, all_friends)
    c.asset_mark()
    c.asset_data.description = (
        "Felt " + name.lower() + " with a stitched smile and editable wool curves."
    )
    c.asset_data.tags.new("Felt Friends")

    def add(data, material, parent=None):
        data.materials.append(material)
        o = bpy.data.objects.new(data.name, data)
        c.objects.link(o)
        o.parent = parent
        return o

    with (aligned / (row["file"] + ".bin")).open("rb") as f:
        magic, n, t, count = map(int, np.fromfile(f, "I", 4))
        p = np.fromfile(f, "f", 3 * n).reshape(-1, 3)
        color = np.fromfile(f, "f", 3 * n).reshape(-1, 3)
        tris = np.fromfile(f, "I", 3 * t)
        strands = np.fromfile(f, "h", 42 * count).reshape(-1, 42)

    def place(a):
        a *= row["scale"]
        a[:, 1] += row["height"]
        return a

    body = make_mesh(name, place(p), tris)
    put(
        body.color_attributes.new("Pigment", "FLOAT_COLOR", "POINT"),
        "color",
        np.c_[color, np.ones(n)],
    )
    image = thumbnail(row, p, color, strands)
    images.append(image)
    set_preview(c, image)
    c.asset_data.catalog_id = CATALOGS["Vegetables" if name in VEGETABLES else "Fruit"]
    tint = color.mean(0).tolist()
    main = add(body, mat(name + " felt", tint, 0.95, "Pigment"))
    main.location = (
        ((i % 10) - (min(10, len(catalog) - 10 * (i // 10)) - 1) / 2) * 0.163,
        0,
        (rows - 1 - i // 10) * 0.20,
    )
    c.instance_offset = main.location
    for part, geo in row["parts"].items():
        points = np.asarray(geo["points"], "f").reshape(-1, 3)
        assert np.isfinite(points).all()
        detail = make_mesh(name + " " + part, points, np.asarray(geo["triangles"]))
        put(
            detail.color_attributes.new("Thread", "FLOAT_COLOR", "POINT"),
            "color",
            np.tile(ink[part].diffuse_color, len(points)),
        )
        add(detail, ink[part], main)
    hair = bpy.data.hair_curves.new(name + " Wool")
    hair.add_curves([12] * count)
    put(
        hair.attributes["position"],
        "vector",
        xyz(place(strands[:, :36].reshape(-1, 3) / 500000.0)),
    )
    put(
        hair.attributes.new("radius", "FLOAT", "POINT"),
        "value",
        np.tile(
            0.000039 * row["scale"] * (1 - 0.78 * np.linspace(0, 1, 12) ** 3), count
        ),
    )
    put(
        hair.attributes.new("Dye", "FLOAT_COLOR", "CURVE"),
        "color",
        np.c_[strands[:, -3:] / 32000.0, np.ones(count)],
    )
    add(hair, mat(name + " wool", tint, 0.9, "Dye"), main)
    print(i + 1, name, flush=True)


for i, row in enumerate(catalog):
    build(i, row)
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        space = area.spaces.active
        space.overlay.show_overlays = False
        space.shading.color_type = "VERTEX"
        space.shading.light = "STUDIO"
        space.region_3d.view_rotation = Quaternion((1, 0, 0), np.pi / 2)
        space.region_3d.view_location = (0, 0, (rows - 1) * 0.1 + 0.08)
        space.region_3d.view_distance = max(1.95, rows * 0.32)
        space.region_3d.view_perspective = "ORTHO"
bpy.context.view_layer.update()
for o in scene.objects:
    if o.type == "CURVES":
        o.hide_set(True)
from model_credits import embed

embed(bpy)
finish_library(all_friends, images, out.parent)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out), compress=True)
