"""Feltify a static model into an editable Blender scene and a web asset."""

import argparse
import re
from pathlib import Path


def parse_options():
    cli = argparse.ArgumentParser(prog="feltify", description=__doc__)
    cli.add_argument("--wool-tint", nargs=3, type=float, metavar=("R", "G", "B"))
    cli.add_argument(
        "--wrap", action="store_true", help="Bridge open leaf surfaces before felting"
    )
    cli.add_argument("--scan", action="store_true")
    cli.add_argument("--dragon-face", action="store_true")
    cli.add_argument(
        "--orient", nargs=3, type=float, default=(0, 0, 0), metavar=("X", "Y", "Z")
    )
    cli.add_argument("input", type=Path, help="GLB, glTF, OBJ, FBX, STL or PLY file")
    cli.add_argument(
        "-o",
        "--output",
        type=Path,
        help="Destination folder (default: <name> - felt beside the input)",
    )
    cli.add_argument("--density", type=float, default=1)
    cli.add_argument("--seed", type=int, default=915)
    cli.add_argument("--voxel-mm", type=float, default=1.1)
    cli.add_argument("--color", help="Override the dye with a six-digit hex color")
    cli.add_argument(
        "--force", action="store_true", help="Replace existing output files"
    )
    args = cli.parse_args()
    if not 0.6 <= args.voxel_mm <= 3 or not 0.1 <= args.density <= 2:
        cli.error("Voxel size must be 0.6 to 3 mm. Density must be 0.1 to 2.")
    src = args.input.expanduser().resolve()
    if not src.is_file():
        cli.error(f"File not found: {src}")
    if src.suffix.lower() not in {".glb", ".gltf", ".obj", ".stl", ".ply", ".fbx"}:
        cli.error("Choose a GLB, glTF, OBJ, FBX, STL or PLY mesh.")
    if args.color is not None and not re.fullmatch(r"#?[0-9a-fA-F]{6}", args.color):
        cli.error("Use six hex digits for --color, for example 65ad9d.")
    directory = args.output or src.parent / (src.stem + " - felt")
    directory = directory.expanduser().resolve()
    if directory.exists() and not directory.is_dir():
        cli.error(f"Output must be a folder: {directory}")
    if not args.force:
        for suffix in (".blend", ".felt"):
            target = directory / (src.stem + suffix)
            if target.exists() or target.is_symlink():
                cli.error(f"{target} exists. Choose another folder or use --force.")
    try:
        directory.mkdir(exist_ok=True, parents=True)
    except OSError as error:
        cli.error(str(error))

    return cli, args, src, directory


def convert():
    cli, args, src, directory = parse_options()
    import bpy
    from felting import rebuild, export

    bpy.ops.wm.read_factory_settings(use_empty=True)
    ext = src.suffix.lower()
    if ext in [".glb", ".gltf"]:
        bpy.ops.import_scene.gltf(filepath=str(src))
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=str(src))
    elif ext == ".stl":
        bpy.ops.wm.stl_import(filepath=str(src))
    elif ext == ".ply":
        bpy.ops.wm.ply_import(filepath=str(src))
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=str(src))
    else:
        cli.error("Choose a GLB, glTF, OBJ, FBX, STL or PLY mesh.")
    scene = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    parts = []
    for obj in list(scene.objects):
        if obj.type != "MESH":
            continue
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(deps), depsgraph=deps)
        if not mesh.polygons:
            continue
        from mathutils import Matrix
        from math import radians

        x, y, z = map(radians, args.orient)
        mesh.transform(
            Matrix.Rotation(y, 4, "Y")
            @ Matrix.Rotation(x, 4, "X")
            @ Matrix.Rotation(z, 4, "Z")
            @ obj.matrix_world
        )
        part = bpy.data.objects.new("Form", mesh)
        parts.append(part)
    if not parts:
        cli.error("No mesh surfaces found")
    for o in list(scene.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for part in parts:
        scene.collection.objects.link(part)
        part.select_set(True)
    o = parts[0]
    bpy.context.view_layer.objects.active = o
    if len(parts) > 1:
        bpy.ops.object.join()
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    o.name = src.stem
    o.location = (0, 0, 0)
    o.scale = (0.096 / max(o.dimensions),) * 3
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if args.color:
        rgb = bytes.fromhex(args.color.strip("#"))
        if len(rgb) != 3:
            cli.error("Use six hex digits.")
        mat = bpy.data.materials.new("Dye")
        mat.diffuse_color = (*(pow(v / 255, 2.2) for v in rgb), 1)
        mat.use_nodes = True
        mat.node_tree.nodes.get("Principled BSDF").inputs[
            "Base Color"
        ].default_value = mat.diffuse_color
        o.data.materials.clear()
        o.data.materials.append(mat)
    if args.scan:
        for mat in o.data.materials:
            nodes = mat.node_tree.nodes
            bs = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
            if o.data.color_attributes.get("Color"):
                continue
            im = next(
                n
                for n in nodes
                if n.type == "TEX_IMAGE" and n.image.colorspace_settings.name == "sRGB"
            )
            mat.node_tree.links.new(im.outputs[0], bs.inputs[0])
        o["wool_scale"] = 0.59
    if args.wrap:
        o["wrap_leaves"] = True
    pigment = rebuild(o, args.seed, args.voxel_mm * 0.001)
    if args.wool_tint:
        import numpy as np

        pigment = np.clip(pigment * np.asarray(args.wool_tint), 0, 1)
        o.data.color_attributes["Pigment"].data.foreach_set(
            "color",
            np.column_stack([pigment, np.ones(len(pigment))]).astype("f").ravel(),
        )
    if args.scan and src.stem == "lettuce-raw":
        # Press the central leaf smooth under the stitches. Lift the darkest
        # scan shadows here so the black eyes remain visible under studio light.
        import numpy as np

        m = o.data
        p = np.array([v.co[:] for v in m.vertices]) * 1000
        x, y, z = p.T
        r = np.hypot(x, (z - 13) * 1.15)
        w = np.clip((25 - r) / 11, 0, 1) * np.clip(-y / 15, 0, 1)
        w = w * w * (3 - 2 * w)
        y[:] = y * (1 - w) + w * (-38 + r * r / 90)
        m.vertices.foreach_set("co", (p * 0.001).astype("f").ravel())
        m.update()
        pigment = np.clip(pigment**0.80 + w[:, None] * [0.052, 0.089, 0.016], 0, 1)
        m.color_attributes["Pigment"].data.foreach_set(
            "color",
            np.column_stack([pigment, np.ones(len(pigment))]).astype("f").ravel(),
        )
    if args.scan and src.stem == "pineapple1-raw":
        # Preserve scanned color gradients. Card the crown with greener wool.
        import numpy as np

        z = np.array([v.co.z for v in o.data.vertices])
        crown = np.clip((z + 0.003) / 0.007, 0, 1)[:, None]
        pigment *= 1 + crown * (np.array([0.38, 1.36, 0.74]) - 1)
        pigment += crown * np.array([0.006, 0.035, 0.003])
        pigment = np.clip(pigment, 0, 1)
        o.data.color_attributes["Pigment"].data.foreach_set(
            "color",
            np.column_stack([pigment, np.ones(len(pigment))]).astype("f").ravel(),
        )
    if args.dragon_face:
        # Needle the front scales into the pink wool, feathering the edge.
        import numpy as np

        g = o.data
        for v in g.vertices:
            x, y, z = v.co
            if y > -0.012:
                continue
            d = (x / 0.021) ** 2 + ((z + 0.011) / 0.015) ** 2
            w = np.clip((1.4 - d) / 0.76, 0, 1)
            w = w * w * (3 - 2 * w)
            if w == 0:
                continue
            v.co.y += float(w * (-0.0308 + 15 * x * x + 13 * (z + 0.011) ** 2 - y))
            c = pigment[v.index]
            pink = np.array([0.94, 0.07, 0.28]) * (0.87 + 0.13 * c[0])
            pigment[v.index] = c * (1 - w) + pink * w
        g.color_attributes["Pigment"].data.foreach_set(
            "color",
            np.column_stack([pigment, np.ones(len(pigment))]).astype("f").ravel(),
        )
        g.update()
    export(o, pigment, directory / (src.stem + ".felt"), args.seed, args.density)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.world = bpy.data.worlds.new("Graphite")
    scene.world.color = (0.042, 0.04, 0.04)
    for p, energy, col in [
        ((-0.22, -0.15, 0.19), 2.8, (1, 0.9, 0.82)),
        ((0.16, 0.18, 0.11), 4, (1, 0.78, 0.56)),
        ((0.2, -0.16, 0.1), 0.42, (0.8, 0.87, 1)),
    ]:
        bpy.ops.object.light_add(type="AREA", location=p)
        lamp = bpy.context.object
        lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()
        lamp.data.energy = energy
        lamp.data.color = col
        lamp.data.size = 0.17
    bpy.ops.object.camera_add(location=(0.11, -0.24, 0.105))
    scene.camera = bpy.context.object
    scene.camera.rotation_euler = (
        (-scene.camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    scene.camera.data.clip_start = 0.001
    scene.render.resolution_x = scene.render.resolution_y = 1024
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.clip_start = 0.001
    bpy.ops.wm.save_as_mainfile(filepath=str(directory / (src.stem + ".blend")))
    for suffix in (".blend", ".felt"):
        print(directory / (src.stem + suffix))


if __name__ == "__main__":
    convert()
