"""Generate the public credit list and retain source details on Blender assets."""

import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
models = json.loads((root / "viewer/produce-credits.json").read_text())
links = {
    "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
    "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
}


def credit_text():
    lines = [
        "# Felt Friends model credits",
        "",
        "The Felt Friends team adapted the source models, adjusted their proportions and colors, and added wool, faces and limbs. The website animates the characters.",
        "",
        "The licenses below apply to the listed source models. Keep the artist, source link, license link and changes with each CC BY adaptation.",
        "",
        "[paprika3D](https://paprika3d.com/) optimized the Sketchfab models for the web and converted the NVIDIA SimReady models to glTF.",
        "",
        "The current fig, grapefruit slice, guava and pomelo use new geometry made for Felt Friends. Their links credit the earlier models in the source archive.",
        "",
        "| Character | Source model | Artist | Source license | Additional changes |",
        "| --- | --- | --- | --- | --- |",
    ]
    for r in sorted(models, key=lambda x: x["name"]):
        title = ("Earlier model · " if r["earlier"] else "") + r["title"]
        note = "Felt Friends rebuilt the shape." if r["earlier"] else r["note"]
        if r["license"] == "Original":
            lines.append(
                f"| {r['name']} | [{title}]({r['url']}) | {r['artist']} | Original work | {note} |"
            )
            continue
        lines.append(
            f"| {r['name']} | [{title}]({r['url']}) · {r['site']} | {r['artist']} | [{r['license']}]({links[r['license']]}) | {note} |"
        )
    return "\n".join(lines) + "\n"


def embed(bpy):
    friends = bpy.data.collections["Felt Friends"]
    assert {c.name for c in friends.children} == {r["name"] for r in models}
    text = bpy.data.texts.get("Credits") or bpy.data.texts.new("Credits")
    text.from_string(credit_text())
    text.use_fake_user = True
    for r in models:
        c = friends.children[r["name"]]
        prefix = "Earlier model" if r["earlier"] else "Source model"
        edits = (
            "Felt Friends rebuilt the shape."
            if r["earlier"]
            else "Adapted geometry and colors. " + r["note"]
        )
        changes = (edits + " Added wool, face and limbs.").replace("  ", " ")
        props = {
            prefix: r["title"],
            prefix + " artist": r["artist"],
            prefix + " URL": r["url"],
            prefix + " license": (
                r["license"] + " " + links.get(r["license"], "")
            ).strip(),
            "Changes": changes,
        }
        if r["site"] in ("Sketchfab", "SimReady"):
            props["Source preparation"] = "paprika3D · https://paprika3d.com/"
        for obj in [c, *c.objects]:
            for key, value in props.items():
                obj[key] = value
        c.asset_data.description = (
            f"{prefix} · {r['title']} by {r['artist']} ({r['license']}). {changes}"
        )
        c.asset_data.author = (
            "Felt Friends"
            if r["earlier"] or r["license"] == "Original"
            else r["artist"] + " / Felt Friends"
        )


if __name__ == "__main__":
    (root / "CREDITS.md").write_text(credit_text())
