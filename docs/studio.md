# Studio guide

Run commands from the repository root.

## Felt Studio

Double-click **Open Felt Studio.command** to start the local viewer with Node.js. Leave the terminal open while using the viewer.

- Drag an object to lift it. Scroll while dragging to move it in depth.
- Shift-drag to rotate an object. Drag empty space to orbit. Scroll to zoom.
The apple and onion walk and pause independently. Lift one to see its surprised expression. The web scene uses portrait lighting.

## Blender

Open **Felt Studio.blend** in Blender 5.3 or later. Use the camera view and press Space to play frames 1–210. Render frame 1 with F12 for the studio still. All textures and the rigid-body cache are in the file.

The two bodies use convex hulls. The felt changes the appearance. The viewer adds visual compression when you grab or drop the felt. The collision shapes remain rigid. The web viewer uses Rapier for live interaction.

To rebuild the Blender file and motion data, run `tools/feltify/make_studio.py` with Python 3.13, bpy 5.3.1, NumPy, and Pillow. To update the web build after editing the source, run `npm run build` in this folder.

## Asset credits

- [Food Apple 01](https://polyhaven.com/a/food_apple_01) by Oliver Harries, Poly Haven.
- [Yellow Onion](https://polyhaven.com/a/yellow_onion) by Kuutti Siitonen, Poly Haven.
- [Make Realistic Felt Renders](https://www.youtube.com/watch?v=0zl94ovM2x8) by Greyscalegorilla inspired the material approach.


## Portrait lighting

Use the pause button at the top left to stop movement and turns. The characters still blink and smile. Select the button again to resume.

Double-click a character to edit its floating name tag. Press Enter to save or Escape to cancel. Clear the name and press Enter to remove the tag. The browser saves each name locally.

Shift-double-click a character to inspect its fibers. Shift-double-click again to return.

Felt Studio.blend contains the Portrait setup. Softbox.blend contains the original white setup. The web viewer approximates the background blur. Blender renders optical depth of field.

To rebuild both lighting setups, run tools/feltify/make_studio.py first. Save its output as Softbox.blend before running tools/feltify/portrait.py. The latter produces studio.png and wool-detail.png.

## Faces in the web viewer

The apple and onion look around, blink and smile at separate random intervals. The system setting for reduced motion keeps the faces still. The Blender scenes and imported assets have no faces.

## Convert another object

1. Double-click **tools/feltify/Feltify.command** on macOS. The first run outside this workspace requires uv and internet access to install Blender Python.
2. Select a static model. Prefer GLB with an embedded base color image. The converter also accepts glTF, OBJ, STL, PLY and FBX.
3. Open the new .blend file in Blender. The converter also writes a .felt file for future use.

Feltify combines mesh parts into one object and scales it to 96 mm. It rounds the shape, blends nearby colors and grows wool fibers. Thin parts can disappear or merge. Complex shader graphs, rigs and animation do not transfer. Imported objects use a rounded box for collisions.

To set the color and density from Terminal, run this command in this folder after setup.

```
./feltify /path/to/model.stl --color 65ad9d --density 1 --voxel-mm 1.1 --seed 915
```

Use --output to select a different output folder. Repeated runs use the same output names.

## Character selector

Select a name to add or remove one character. A check mark shows which characters are present. The viewer starts with Apple and Onion. Changing the selection arranges the group in rows and resets zoom. Clear all selections to start again.

Mint released the three source models under CC0. The sources folder includes the original GLB files, individual felt Blender models, and web binaries. The faces, movement and selector run in the browser.

- [Lemon](https://mint.gg/free-3d-models/lemon)
- [Ripe Yellow Banana](https://mint.gg/free-3d-models/ripe-yellow-banana)
- [Pink Dragon Fruit](https://mint.gg/free-3d-models/pink-dragon-fruit)

Rebuild the new assets with these commands. Copy each output .felt file to the matching .bin name in sources after conversion.

```
./feltify sources/lemon.glb --orient 0 90 0 --force --output sources
./feltify sources/banana.glb --orient 0 -32 90 --force --output sources
./feltify sources/dragon.glb --orient 0 0 -120 --dragon-face --force --output sources
```

Click a fruit for a grin. The fruits walk independently and swing their arms. Body contact makes both wince and step away. Only the simple body colliders trigger this response. Reduced motion disables autonomous walks.

## Orchard collection

Open Produce to add or remove any of the 53 characters. Close it with Escape or tap the scene. Each character can appear once. The viewer limits the total number of visible fibers in larger groups. Shift-double-click a character to inspect it at full fiber density.

The original orchard collection used these Mint models. See CREDITS.md for the current replacements. The files in sources include the original GLB, the felt Blender model and the web binary for each. The grapes form one character. The avocado and grapes have adjusted dyes for contrast.

- [ripe mango](https://mint.gg/free-3d-models/ripe-mango)
- [navel orange](https://mint.gg/free-3d-models/navel-orange)
- [red strawberry](https://mint.gg/free-3d-models/red-strawberry)
- [whole avocado](https://mint.gg/free-3d-models/whole-avocado)
- [ripe peach](https://mint.gg/free-3d-models/ripe-peach)
- [purple grape bunch](https://mint.gg/free-3d-models/purple-grape-bunch)
- [ripe pineapple](https://mint.gg/free-3d-models/ripe-pineapple)
- [brown coconut](https://mint.gg/free-3d-models/brown-coconut)
- [watermelon slice](https://mint.gg/free-3d-models/watermelon-slice)
- [cantaloupe half](https://mint.gg/free-3d-models/cantaloupe-half)
- [honeydew melon](https://mint.gg/free-3d-models/honeydew-melon)
- [papaya half](https://mint.gg/free-3d-models/papaya-half)

Use the existing Python environment to rebuild the models.

```
.venv/bin/python tools/feltify/orchard.py ripe-mango ripe-peach
.venv/bin/python tools/feltify/slices.py
```

## Updated models

See [source credits](../CREDITS.md). The active replacement files are pineapple1, orange2, coconut0, grapes1, berry3 and avocado-scan. The cantaloupe and papaya retain their original sources with finer remeshing and revised texture transfer.

The decoded source models are in sources/scans. To regenerate the felt files, run these commands from this directory.

```
.venv/bin/python tools/feltify/scans.py
.venv/bin/python tools/feltify/avocado_scan.py
```

## Rendering checks

The app skips unchanged frames, stops the drawing loop in hidden tabs, and spaces out autonomous actions. Interactions retain the normal drawing rate. The graphics card uses 16-bit indices where the mesh allows them. This saves 660,168 bytes for the apple and onion index buffers.

A 1200 × 800 headless Chrome test with two resting characters recorded 39 animation callbacks over 650 ms. The instanced draw counter stayed at 954. After a click, it increased to 1,368. Run tests/idle.mjs with Playwright and a running viewer to repeat this check. Timing depends on random activity.

In the separate 920 × 640 shader benchmark, two reversed-order 64-frame runs used synchronized pixel readback. Active frames averaged 9.86 ms before and 9.84 ms after. The difference is too small to establish a speedup. The compared images matched pixel for pixel.

At full density the original pair submits 210,000 strands, with 11 line segments per strand. Drawing all these strands with the current geometry requires 2,310,000 line segments and 2,520,000 distinct knot positions per frame. This is a workload bound for that method. It does not establish a minimum frame time for other rendering methods.

## Produce and performance

Select Produce to open the list. See produce-scout.md for the original Mint assets. See CREDITS.md and savory-credits.md for the eight replacement models. The cherry now walks alone. Kiwi and star fruit use custom cut surfaces. The durian uses sculpted rows of spikes on the original mesh.

The viewer checks the frame rate in the background. You can add another character as soon as the current model loads. The viewer keeps frame samples across additions and skips load time. It ignores three warmup frames and the longest interval in each of two consecutive windows of at least 550 ms. The cutoff is 70% of the starting frame rate, with a minimum of 30 fps and a maximum of 40 fps. Both windows must fall below the cutoff before the app pauses further additions. Intentional idle time and time in a hidden tab do not count.

Selected characters stay available for removal. Remove one to release its resources and check again. Select Retest to check the same group. The current scene stays visible. The viewer loads one additional model at a time.

Run these commands in the project environment to regenerate the additional assets and check the guard.

```
.venv/bin/python tools/feltify/savory.py
.venv/bin/python tools/feltify/harvest.py
.venv/bin/python tools/feltify/cuts.py
.venv/bin/python tools/feltify/pear.py
.venv/bin/python tools/feltify/detail.py
node tests/performance.test.mjs
```

Before these replacements, on the test MacBook with an Apple M4 Pro and 48 GB of memory, headless Chrome used Metal at 2880 × 1800. With 35 selected, requestAnimationFrame averaged 51.7 callbacks per second over 10 seconds. The viewer limits total visible strands in groups. The result depends on browser, screen size and other load. It does not predict the maximum for a larger collection.

## Build the 18 models in sources/next

See [source credits](../sources/next/CREDITS.md). Run these commands from the felt directory.

1. Run `npm install` in the felt directory if necessary.
2. Build the Blender files and web models with `.venv/bin/python tools/feltify/next_detail.py`.
3. Apply the web revisions with `.venv/bin/python tools/feltify/refine_market.py`.
4. Rebuild the viewer with `npm run build`.
5. Run `node tests/market-faces.mjs` to test the 15 newest faces.
6. With the viewer running on port 5188, run `node tests/next.mjs` for the first three characters.
7. Run `node tests/market.mjs` to test the other 15 characters in groups of three.

The build script decodes the compressed models automatically. To rebuild one model, use its filename without the extension, such as `.venv/bin/python tools/feltify/next_detail.py grapefruit-slice`.

### Web revisions

The Blender files retain all 15 scan or source conversions. The viewer uses custom shapes for grapefruit, guava and pomelo. The other revisions adjust color or shape on lychee, nectarine, lettuce, Fresno chili, zucchini and cucumber. The script `tools/feltify/refine_market.py` reads these six original conversions from `sources/market-base`.

### Revised web models

Run `.venv/bin/python tools/feltify/refine_market.py` to rebuild the nine revised web models. The script saves the original scans in `sources/market-base` on first use. It builds the grapefruit slice, guava slice and pomelo from new geometry. The original scan credits apply to the source collection. The Blender files retain the original shapes.

Run `npm test` to check the shoulder and hip positions, proximity detection and frame rate controls.
