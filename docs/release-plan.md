# Free Blender library release plan

Use [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) for the first download. Each file must be smaller than 2 GiB.
The combined Blender file fits. The existing 2.2 GiB studio archive exceeds this limit.

## Initial inspection before the credits update

Blender 5.3 opened `Felt Friends.blend` (874 MiB) with scripts disabled.
It reported 58 character assets, one full collection and no external file paths.
All character names matched the [model index](models.md).
None of the 59 assets had a saved preview, catalog assignment, author or license field.

The first file omitted five vegetable credits. The [credits generator](../tools/model_credits.py) now reads the full model list.
Rebuild the library and check the embedded credits and author fields again before publication.

## Before release

1. Match each character to its actual input mesh in [the collection builder](../tools/collection.py).
   It reads the web meshes. Grapefruit, guava and pomelo differ from the individual Blender files.
2. Check each source page and retain evidence of its license. Include the [studio sources](studio.md), [Mint list](produce-scout.md) and [additional credits](../sources/next/CREDITS.md).
3. Resolve replacements before assigning licenses. For example, the current eggplant credits identify [NVIDIA](https://huggingface.co/datasets/nvidia/simready-assets), while the earlier list identifies Mint.
4. Record the creator, title, source link, license link, supplied notices and modifications for each asset.
   [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) allows commercial reuse with attribution and prohibits additional restrictions.
5. Obtain the creator's license choice for original contributions. Keep source terms intact. Decide the software license separately.
6. Embed the complete credits in Blender. Include the same text in the download and populate each asset's metadata.
7. Generate individual previews. Save [Blender catalogs](https://docs.blender.org/manual/en/3.4/files/asset_libraries/catalogs.html) for fruit, vegetables and the full collection.
8. Package one folder with the Blender file, `blender_assets.cats.txt`, credits, license notices and installation instructions.
9. Extract the archive outside the repository. Add that folder under Blender Preferences → File Paths → Asset Libraries.
10. In a new scene, drag individual characters and the complete collection from the [Asset Browser](https://docs.blender.org/manual/en/latest/editors/asset_browser.html).
    Check placement, wool, colors and faces. Record the tested Blender version.
11. Publish the tested ZIP and its SHA-256 checksum with a versioned GitHub release.

## Optional distribution

- On [itch.io](https://itch.io/docs/creators/pricing), select **No payments** for a free download. Follow its [generation and disclosure rules](https://itch.io/docs/creators/quality-guidelines).
- [Blendkit](https://www.blendkit.com/docs/licenses/) offers CC0 and Royalty Free. Neither matches the full collection's attribution requirements. Consider only separately cleared assets there.
