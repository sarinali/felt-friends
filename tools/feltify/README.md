# Feltify

Feltify converts a static mesh into an editable Blender scene and a binary web mesh.
It accepts GLB, glTF, OBJ, FBX, STL, and PLY files. Keep external textures beside the model in their original paths.

Install [uv](https://docs.astral.sh/uv/) and run these commands from the repository root.
The first conversion needs internet access to install Python 3.13 and Blender's Python module.

```sh
./feltify --help
./feltify sources/banana.glb --output /tmp/banana-felt
./feltify "my model.obj" --color 65ad9d --density 0.7
```

Without `--output`, Feltify creates a folder beside the input file with the suffix ` - felt`.
Feltify stops if either output exists. Use `-o` to choose another folder or `--force` to replace the files.

| Option | Effect |
| --- | --- |
| `--density` | Set fiber density from 0.1 to 2. The default is 1. |
| `--voxel-mm` | Set mesh spacing from 0.6 to 3 mm. Smaller values retain more detail. |
| `--color` | Replace the source color with six hexadecimal digits. |
| `--orient X Y Z` | Rotate the mesh in degrees before conversion. |

Open the resulting `.blend` file in Blender. The `.felt` file contains geometry and fiber data.
The [viewer](../../viewer/wool.js) reads this format as `.bin`. Conversion does not add a character to the selector.

On macOS, double-click **Feltify.command** to choose a model in Finder.
