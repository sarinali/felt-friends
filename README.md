# Felt Friends

Pick a fruit or vegetable, watch it walk, and lift it to see its expression.

![All 58 Felt Friends fruits and vegetables together in six rows](previews/felt-friends-group.jpg)

## Open the viewer

With Node.js 22.22.3 installed, run `npm start` from the repository root.
Open [Felt Studio](http://127.0.0.1:5188) and select **Produce**.

Drag upward to lift a character. Select **How to play** for [all controls](docs/controls.md).

Select **Credits** to search for a character, artist or source. The **Produce** menu also shows the credits for selected characters.

In the Blender collection, open **Credits** in the Text Editor. Each character and its objects also store source details in Custom Properties.

## Turn a model into felt

Install [uv](https://docs.astral.sh/uv/). On macOS or Linux, run this command with your model path.

```sh
./feltify model.glb
```

The first run installs the Python dependencies. Open `model - felt/model.blend` in Blender.
The same folder contains `model.felt` for the web viewer.

## Explore the project

- [Models](docs/models.md) · Find a character by name or browse the [source scans](sources/).
- [Feltify](tools/feltify/) · Choose a file format, color, or fiber density.
- [Studio guide](docs/studio.md) · Rebuild the collection and run the tests.
- [Credits](CREDITS.md) · Check the source and license for each model.

## Verify a checkout

Run `npm ci`, then `npm run verify`. This checks the viewer, converts a sample model in a temporary folder, and rebuilds the viewer.

See the [engineering guide](docs/engineering.md) for TypeScript, browser tests, and performance checks.

## Bundle the Blender assets

After changing an asset, follow the [release checklist](docs/release-plan.md).
Run `npm run release:check` to see which inputs changed. Run `npm run release:build -- 1.0.0-rc.1` with a new version to build the downloads.
