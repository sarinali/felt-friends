"""Build selected produce or all 18. Decode compressed meshes from the originals."""
from pathlib import Path
import subprocess, sys, tempfile

root = Path(__file__).resolve().parents[2]
sources = root / 'sources'
profiles = {
    'ginger': ('food_ginger_01/food_ginger_01_2k.gltf', (0,0,0)),
    'pomegranate': ('food_pomegranate_01/food_pomegranate_01_2k.gltf', (0,0,0)),
    'savoy-cabbage': ('savoy-cabbage-raw.glb', (0,0,0)),
    'sweet-potato': ('sweet_potato/sweet_potato_2k.gltf', (0, 0, 0)),
    'lime': ('food_lime_01/food_lime_01_2k.gltf', (0, 0, 0)),
    'lychee': ('food_lychee_01/food_lychee_01_2k.gltf', (0, 0, 0)),
    'cauliflower': ('cauliflower-raw.glb', (44, 0, 180)),
    'fresno-chili': ('fresno-chili-raw.glb', (0, 12, -9)),
    'beetroot': ('beetroot-raw.glb', (0, 0, 0)),
    'lettuce': ('lettuce-raw.glb', (42, 0, 0)),
    'mushroom': ('mushroom-raw.glb', (0, 0, 0)),
    'grapefruit-slice': ('grapefruit-slice-raw.glb', (91, 0, 0)),
    'guava': ('guava-raw.glb', (0, 0, 0)),
    'nectarine': ('nectarine-raw.glb', (0, 0, 0)),
    'pomelo': ('pomelo-raw.glb', (-65, 0, 0)),
    'fig': ('fig-raw.glb', (0, 0, 0)),
    'zucchini': ('zucchini-raw.glb', (0, -90, 0)),
    'cucumber': ('cucumber-raw.glb', (0, 0, 90)),
}
for slug in sys.argv[1:] or profiles:
    file, angles = profiles[slug]
    src = sources / 'next' / file
    if file.endswith('-raw.glb'):
        subprocess.run(['node', str(Path(__file__).resolve().parent/'decode.mjs'), str(src.with_name(slug+'.glb'))], check=True)
    with tempfile.TemporaryDirectory(dir=sources) as tmp:
        subprocess.run([sys.executable, str(Path(__file__).resolve().parent/'feltify.py'), str(src), '--scan',
                        *(['--wrap'] if slug in ('cauliflower','lettuce') else []),
                        '--orient', *map(str, angles), '--density', '.85',
                        '--voxel-mm', '.61', '--output', tmp], check=True)
        for ext, target in [('felt','bin'), ('blend','blend')]:
            (Path(tmp)/f'{src.stem}.{ext}').replace(sources/f'{slug}.{target}')
