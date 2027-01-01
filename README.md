# Felt Friends

Pick a fruit or vegetable, watch it walk, and lift it to see its expression.

![Felt Friends collection](previews/collection.png)

## Open the viewer

With Node.js 22.22.3 installed, run `npm start` from the repository root.
Open [Felt Studio](http://127.0.0.1:5188) and select **Produce**.

Sweep the pointer over a character or rub it sideways to see it blush and close its eyes.
Drag upward to lift it. Hold Shift while you drag to rotate it.
Double-click to inspect the fibers.

## Turn a model into felt

Install [uv](https://docs.astral.sh/uv/). On macOS or Linux, run this command with your model path.

```sh
./feltify model.glb
```

The first run installs the Python dependencies. Open `model - felt/model.blend` in Blender.
The same folder contains `model.felt` for the web viewer.

## Explore the project

- [Models](sources/) · Download individual Blender files, web meshes, and source scans.
- [Feltify](tools/feltify/) · Choose a file format, color, or fiber density.
- [Studio guide](docs/studio.md) · Rebuild the collection and run the tests.
- [Credits](CREDITS.md) · Check the source and license for each model.

## Verify a checkout

Run `npm ci`, then `npm run verify`. This checks the viewer, converts a sample model in a temporary folder, and rebuilds the viewer.
