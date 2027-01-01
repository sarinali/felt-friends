# Release the Blender collection

Build a complete candidate whenever an active model, character pose, credit, or export tool changes.
The [viewer catalog](../viewer/catalog.ts) defines membership. Its imported lists are part of the catalog.
A replacement removes the previous model from the new downloads. Earlier versions stay intact.

## Prepare a candidate

Use Node.js 22.22.3, Python 3.13 and [uv](https://docs.astral.sh/uv/). Run commands from the repository root.
The first build installs Blender's Python module, NumPy and Pillow in the local virtual environment.

1. Run `npm ci`.
2. Update each changed character's `.bin`, `.blend`, catalog entry and [credit record](../viewer/produce-credits.json).
3. Run `python3 tools/model_credits.py` to refresh the source credits.
4. Run `npm run models` to refresh the [character index](models.md).
5. Run `npm run release:check` to list changes since the last bundle.
6. Choose a new version. Increment the patch number for fixes or the minor number for additions.
7. Run `npm run release:build -- 1.0.0-rc.1` with the new version.
8. Run `npm run verify`.
9. Run `npm run release:verify` to compare the local ZIPs with their recorded checksums.
10. Commit [asset-release.json](../asset-release.json) with the matching inputs. Keep the downloads outside Git.

The check fails when a catalog entry, input file, or release tool differs from the recorded version.
It runs in `npm run verify` and works on a fresh checkout without the downloads.
The build checks inputs again before saving the result. If an input changes during export, rebuild after the edit.
A failed build leaves the previous candidate intact. A successful build cannot overwrite an existing version folder.

## Contents of each version folder

| File in `releases/<version>/` | Use |
| --- | --- |
| `*-library.zip` | Install this ZIP to get all current characters, their previews, and the complete collection in Blender. |
| `*-models-NN.zip` | Download all numbered parts for the original editable conversions. These can differ from the characters in the library. |
| `manifest.json` | Match each character to its slug, input checksums and archive checksums. |
| `SHA256SUMS` | Verify downloads with `shasum -a 256 -c SHA256SUMS` in the version folder. |

Each ZIP includes the credits, installation instructions and a character list. Source scans, backups and obsolete models stay outside the bundle.
The exporter starts another model ZIP before the contents exceed 1,900 MiB. It stops if a ZIP reaches the [GitHub file limit](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases).
If the combined file reaches that limit, split the Blender library into multiple files before publishing.

## Review before publication

1. Compare new and removed slugs with the previous manifest. Check replacements for unintended omissions.
2. Review source links, authors, license notices and edits against the original sources.
3. Confirm permission for original contributions separately. The [source credits](../CREDITS.md) describe the inputs.
4. Keep the required [CC BY attribution](https://creativecommons.org/licenses/by/4.0/) in the files and download page.
5. Extract the library outside the repository. Follow the [installation instructions](install-library.md).
6. In a new scene, drag in changed characters and the full collection. Check placement, wool, faces and previews.
7. Record the Blender version, changes and test results in the release notes.
8. After approval, tag the verified commit. Attach the ZIPs, manifest and checksums to its GitHub Release.
9. Download the published files and verify their checksums.

The build never publishes, tags, or changes licenses. Review [itch.io](https://itch.io/docs/creators/quality-guidelines) or [Blendkit](https://www.blendkit.com/docs/licenses/) terms separately before using those platforms.

See [GitHub upload instructions](upload-release.md) for draft creation and checksum verification.
