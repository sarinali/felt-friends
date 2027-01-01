"""Build a local, versioned Blender library and editable model downloads."""

import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "releases"
RECORD = ROOT / "asset-release.json"
PYTHON = ROOT / ".venv/bin/python"
LIMIT = 1900 * 1024**2
TITLE = "Felt Friends"
BLEND = TITLE + ".blend"


def digest(path):
    with path.open("rb") as stream:
        h = hashlib.sha256()
        for chunk in iter(lambda: stream.read(1024**2), b""):
            h.update(chunk)
        return h.hexdigest()


def catalog():
    script = "import {species} from './viewer/catalog.ts'; console.log(JSON.stringify(species.map(([name,slug,color,scale,face,anchors])=>({name,slug,color,scale,face,anchors}))))"
    rows = json.loads(
        subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=ROOT)
    )
    if not rows or any(
        len({r[k].casefold() for r in rows}) != len(rows) for k in ("name", "slug")
    ):
        raise ValueError("The catalog must have unique names and slugs")
    if not all(re.fullmatch(r"[a-zA-Z0-9_-]+", r["slug"]) for r in rows):
        raise ValueError("Unsafe model filename")
    return rows


def snapshot():
    rows = catalog()
    files = [
        "package-lock.json",
        "CREDITS.md",
        "viewer/produce-credits.json",
        "docs/install-library.md",
    ]
    files += [
        "viewer/" + name + ".ts"
        for name in "catalog market savory harvest faces joints walk wool upright proximity".split()
    ]
    files += [
        "tools/" + name
        for name in "collection.mjs collection.py asset_library.py model_credits.py check_library.py release.py".split()
    ]
    files += [f"sources/{r['slug']}.{ext}" for r in rows for ext in ("bin", "blend")]
    return {"characters": rows, "inputs": {file: digest(ROOT / file) for file in files}}


def differences(old, new):
    a, b = old.get("inputs", {}), new["inputs"]
    paths = sorted(k for k in a.keys() | b.keys() if a.get(k) != b.get(k))
    if old.get("characters") != new["characters"]:
        paths.append("character list")
    return paths


def run(*args):
    subprocess.run(args, cwd=ROOT, check=True)


def library(work, rows):
    aligned = work / "aligned"
    aligned.mkdir()

    def extract(worker):
        path = work / f"poses-{worker}.json"
        run("node", "tools/collection.mjs", path, aligned, str(worker), "3")
        return json.loads(path.read_text())

    with ThreadPoolExecutor(max_workers=3) as pool:
        poses = {r["file"]: r for part in pool.map(extract, range(3)) for r in part}
    pose = work / "poses.json"
    pose.write_text(json.dumps([poses[r["slug"]] for r in rows]))
    run(PYTHON, "tools/collection.py", pose, work / BLEND)
    run(PYTHON, "tools/check_library.py", work / BLEND)


def volumes(files, limit=LIMIT):
    group = []
    size = 0
    for path in files:
        length = path.stat().st_size
        if length > limit:
            raise ValueError(
                f"{path.name} exceeds the archive budget. Split the model before release."
            )
        if size + length > limit:
            yield group
            group = []
            size = 0
        group.append(path)
        size += length
    if group:
        yield group


def archive(path, files, manifest):
    with ZipFile(path, "w") as z:
        for name, file in files.items():
            z.write(file, TITLE + "/" + name)
        z.write(ROOT / "CREDITS.md", TITLE + "/CREDITS.md")
        z.write(ROOT / "docs/install-library.md", TITLE + "/README.md")
        z.writestr(TITLE + "/manifest.json", json.dumps(manifest, indent=2) + "\n")
    if path.stat().st_size >= 2**31:
        raise ValueError("Archive exceeds GitHub file limit: " + path.name)
    with ZipFile(path) as z:
        if z.testzip() is not None:
            raise ValueError("ZIP integrity check failed: " + path.name)
        expected = set(files) | {"manifest.json", "CREDITS.md", "README.md"}
        if set(z.namelist()) != {TITLE + "/" + name for name in expected}:
            raise ValueError("Unexpected archive contents")


def package(work, target, version, state):
    prefix = "felt-friends-" + version
    manifest = {"version": version, "characters": state["characters"]}
    archive(
        target / (prefix + "-library.zip"),
        {p: work / p for p in [BLEND, "blender_assets.cats.txt"]},
        manifest,
    )
    paths = [ROOT / "sources" / (row["slug"] + ".blend") for row in state["characters"]]
    for i, part in enumerate(volumes(paths), 1):
        archive(
            target / (prefix + f"-models-{i:02d}.zip"),
            {"models/" + p.name: p for p in part},
            {**manifest, "included": [p.stem for p in part]},
        )
    hashes = {p.name: digest(p) for p in sorted(target.glob("*.zip"))}
    (target / "SHA256SUMS").write_text(
        "".join(f"{h}  {name}\n" for name, h in hashes.items())
    )
    return hashes


def build(version):
    if not re.fullmatch(r"\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?", version):
        raise ValueError("Use a version such as 1.0.0-rc.1")
    final = OUTPUT / version
    if final.exists():
        raise ValueError("This version already exists. Choose a new version.")
    OUTPUT.mkdir(exist_ok=True)
    run(
        "node",
        "--test",
        "tests/models.test.mjs",
        "tests/credits.test.mjs",
        "tests/joints.test.mjs",
    )
    if not PYTHON.exists():
        run("uv", "venv", "--python", "3.13", ROOT / ".venv")
    if subprocess.call(
        [PYTHON, "-c", "import bpy,numpy,PIL; assert bpy.app.version == (5,3,1)"]
    ):
        run("uv", "pip", "install", "--python", PYTHON, "bpy==5.3.1", "numpy", "pillow")
    from model_credits import credit_text

    if (ROOT / "CREDITS.md").read_text() != credit_text():
        raise ValueError("Refresh the credits with python3 tools/model_credits.py")
    state = snapshot()
    with tempfile.TemporaryDirectory(dir=OUTPUT) as tmp:
        work = Path(tmp)
        target = work / "bundle"
        target.mkdir()
        library(work, state["characters"])
        hashes = package(work, target, version, state)
        changed = differences(state, snapshot())
        if changed:
            raise ValueError(
                "Inputs changed during export. Rebuild: " + ", ".join(changed)
            )
        record = (
            json.dumps({"version": version, **state, "archives": hashes}, indent=2)
            + "\n"
        )
        (target / "manifest.json").write_text(record)
        target.rename(final)
        pending = work / RECORD.name
        pending.write_text(record)
        pending.replace(RECORD)
    print(f"Built {len(state['characters'])} characters in {final}")


def check(local):
    record = json.loads(RECORD.read_text()) if RECORD.exists() else {}
    changed = differences(record, snapshot())
    if changed:
        raise ValueError(
            "Bundle is stale. Run npm run release:build -- <new-version>. Changes: "
            + ", ".join(changed)
        )
    if local:
        folder = OUTPUT / record["version"]
        if (folder / "manifest.json").read_bytes() != RECORD.read_bytes():
            raise ValueError("Release manifest mismatch")
        if {f.name: digest(f) for f in folder.glob("*.zip")} != record["archives"]:
            raise ValueError("Missing, extra or altered ZIP")
        expected = "".join(f"{h}  {name}\n" for name, h in record["archives"].items())
        if (folder / "SHA256SUMS").read_text() != expected:
            raise ValueError("Checksum list mismatch")
    print(
        f"Current bundle: {record['version']} ({len(record['characters'])} characters)"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="operation", required=True)
    commands.add_parser("build").add_argument("version")
    commands.add_parser("check").add_argument("--local", action="store_true")
    args = parser.parse_args()
    try:
        if args.operation == "build":
            build(args.version)
        else:
            check(args.local)
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
