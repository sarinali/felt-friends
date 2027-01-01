"""Build Blender catalog metadata and thumbnails from the actual character geometry."""

from uuid import uuid5, NAMESPACE_URL
import numpy as np
from PIL import Image, ImageDraw

VEGETABLES = set(
    "Onion Radish Broccoli Eggplant Carrot Tomato Garlic Corn Ginger Cauliflower Beetroot Lettuce Mushroom Zucchini Cucumber Pumpkin Artichoke".split()
) | {
    "Bell pepper",
    "Savoy cabbage",
    "Fresno chili",
    "Sweet potato",
    "Butternut squash",
    "Turnip",
}
CATALOGS = {
    label: str(
        uuid5(NAMESPACE_URL, "https://github.com/sarinali/felt-friends/" + label)
    )
    for label in ("Fruit", "Vegetables", "Collection")
}


def set_preview(collection, image):
    preview = collection.preview_ensure()
    preview.image_size = image.size
    preview.image_pixels_float = (
        np.asarray(image.convert("RGBA"), dtype=np.float32)[::-1] / 255
    ).ravel()


def thumbnail(row, points, colors, strands):
    # Orthographic front view. Draw the fur from back to front and overlay the stitches.
    scale = row["scale"]
    tips = strands[:, 33:36].astype(float) / 500000 * scale
    tips[:, 1] += row["height"]
    vertices = [
        np.asarray(part["points"]).reshape(-1, 3) for part in row["parts"].values()
    ]
    bounds = np.concatenate([points, *vertices])
    center = (bounds.max(0) + bounds.min(0)) / 2
    factor = 222 / np.ptp(bounds, axis=0)[:2].max()

    def project(coords):
        return ((coords[:, :2] - center[:2]) * [factor, -factor] + 128).astype(int)

    canvas = Image.new("RGB", (256, 256), "#f6f3ed")
    draw = ImageDraw.Draw(canvas)
    limbs = row["parts"]["Limbs"]
    xy = project(np.asarray(limbs["points"]).reshape(-1, 3))
    for triangle in np.asarray(limbs["triangles"]).reshape(-1, 3):
        draw.polygon(xy[triangle].ravel().tolist(), fill="#29211e")
    for coords, dye, size in [
        (points, colors, 3),
        (tips, strands[:, -3:] / 32000.0, 1),
    ]:
        order = coords[:, 2].argsort()
        xy = project(coords)[order]
        light = np.clip(
            0.87 + (129 - xy[:, 1]) / 700 + (122 - xy[:, 0]) / 900, 0.54, 1.2
        )
        rgb = np.clip(
            255 * np.maximum(0, dye[order]) ** (1 / 2.2) * light[:, None], 0, 255
        ).astype("uint8")
        pixels = np.array(canvas)
        for dx in range(-size, size + 1):
            for dy in range(-size, size + 1):
                if dx * dx + dy * dy > size * size:
                    continue
                x, y = (xy + [dx, dy]).T
                keep = (x >= 0) & (x < 256) & (y >= 0) & (y < 256)
                pixels[y[keep], x[keep]] = rgb[keep]
        canvas = Image.fromarray(pixels)
    draw = ImageDraw.Draw(canvas)
    for name, part in row["parts"].items():
        if name == "Limbs":
            continue
        xy = project(np.asarray(part["points"]).reshape(-1, 3))
        for triangle in np.asarray(part["triangles"]).reshape(-1, 3):
            draw.polygon(xy[triangle].ravel().tolist(), fill="#211918")
    return canvas


def finish_library(parent, images, folder):
    path = folder / "blender_assets.cats.txt"
    lines = ["VERSION 1"] + [
        f"{uid}:Felt Friends/{label}:{label}" for label, uid in CATALOGS.items()
    ]
    path.write_text("\n".join(lines) + "\n")
    parent.asset_data.author = "Felt Friends"
    parent.asset_data.catalog_id = CATALOGS["Collection"]
    parent.asset_data.description = (
        "All characters. See Credits for the source licenses and changes."
    )
    grid = Image.new("RGB", (256, 256), "#f6f3ed")
    for slot, im in enumerate(images[:: max(1, len(images) // 4)][:4]):
        grid.paste(im.resize((128, 128)), (128 * (slot % 2), 128 * (slot // 2)))
    set_preview(parent, grid)
