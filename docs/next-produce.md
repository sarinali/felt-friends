# Produce sources for Felt Friends

All 18 models are in the Produce selector. See [credits and modifications](../sources/next/CREDITS.md).

## Five Poly Haven models

[Poly Haven releases its assets under CC0](https://polyhaven.com/license). I downloaded the 2K glTF files and verified the supplied checksums for each mesh and texture. Use the manifest’s `gltf → 2k → gltf → include` entries to preserve the relative file paths.

| Source | Artist | Triangles | Download |
|---|---|---:|---|
| [Ginger root](https://polyhaven.com/a/food_ginger_01) | Oliver Harries | 7,205 | [glTF](https://dl.polyhaven.org/file/ph-assets/Models/gltf/2k/food_ginger_01/food_ginger_01_2k.gltf) · [Manifest](https://api.polyhaven.com/files/food_ginger_01) |
| [Sweet potato](https://polyhaven.com/a/sweet_potato) | Jan Martens | 2,042 | [glTF](https://dl.polyhaven.org/file/ph-assets/Models/gltf/2k/sweet_potato/sweet_potato_2k.gltf) · [Manifest](https://api.polyhaven.com/files/sweet_potato) |
| [Pomegranate](https://polyhaven.com/a/food_pomegranate_01) | Oliver Harries | 8,142 | [glTF](https://dl.polyhaven.org/file/ph-assets/Models/gltf/2k/food_pomegranate_01/food_pomegranate_01_2k.gltf) · [Manifest](https://api.polyhaven.com/files/food_pomegranate_01) |
| [Lime](https://polyhaven.com/a/food_lime_01) | Oliver Harries | 8,100 | [glTF](https://dl.polyhaven.org/file/ph-assets/Models/gltf/2k/food_lime_01/food_lime_01_2k.gltf) · [Manifest](https://api.polyhaven.com/files/food_lime_01) |
| [Lychee](https://polyhaven.com/a/food_lychee_01) | Oliver Harries | 6,783 | [glTF](https://dl.polyhaven.org/file/ph-assets/Models/gltf/2k/food_lychee_01/food_lychee_01_2k.gltf) · [Manifest](https://api.polyhaven.com/files/food_lychee_01) |

## Eleven scans and two realistic models

The [paprika3D library](https://paprika3d.com/docs/models/fruit) lists these downloads under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each GLB passed header and file length checks and contains one mesh and embedded images. Decode meshopt compression before Blender import.

Retain the author, linked source, and license with each use. Credit paprika3D for web optimization. Describe the edits, including remeshing, wool, and animation. The two NVIDIA assets are realistic models. The catalog labels the other eleven as scans.

| Source | Artist | Triangles | Max texture | Download |
|---|---|---:|---:|---|
| [Savoy cabbage](https://sketchfab.com/3d-models/4cc04b1efc7844a2b14a87b3b4add58c) | marcovolino | 169,142 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/4cc04b1efc7844a2b14a87b3b4add58c.glb) |
| [Cauliflower](https://sketchfab.com/3d-models/d2ba8154fb1a4303928d657beeb2b8f2) | ruda5 | 83,509 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/d2ba8154fb1a4303928d657beeb2b8f2.glb) |
| [Fresno chili](https://sketchfab.com/3d-models/a19916a62ebb40d08d2f2c7cb279de1b) | Arkify 3D | 60,000 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/a19916a62ebb40d08d2f2c7cb279de1b.glb) |
| [Beetroot](https://sketchfab.com/3d-models/2c298c6d21304ef1b11f74978b41ff5e) | Sander Mettes | 67,302 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/2c298c6d21304ef1b11f74978b41ff5e.glb) |
| [Lettuce](https://sketchfab.com/3d-models/8f90f3b75fe14938aeb99324e01b3fef) | Reconlabs | 64,341 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/8f90f3b75fe14938aeb99324e01b3fef.glb) |
| [Mushroom](https://sketchfab.com/3d-models/299a471769584830b5bb14cf879a16fb) | Meshfinder | 4,994 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/299a471769584830b5bb14cf879a16fb.glb) |
| [Grapefruit slice](https://sketchfab.com/3d-models/3019fe19701b44f18f6c49603b4b89f9) | Arkify 3D | 60,000 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/3019fe19701b44f18f6c49603b4b89f9.glb) |
| [Guava](https://sketchfab.com/3d-models/b36256a5d99941008bb1a95be62bf741) | mjk | 189,028 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/b36256a5d99941008bb1a95be62bf741.glb) |
| [Nectarine](https://sketchfab.com/3d-models/e7bd52ef34b64c07920061c70fd0dd6c) | Moshe Caine | 75,382 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/e7bd52ef34b64c07920061c70fd0dd6c.glb) |
| [Pomelo](https://sketchfab.com/3d-models/02063b21b136423ebd03471ed875b23d) | Mantas Talmantas | 22,328 | 1,024 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/02063b21b136423ebd03471ed875b23d.glb) |
| [Fig](https://sketchfab.com/3d-models/888de04c27a2480ea720f2a914e7052c) | businessyuen | 88,892 | 512 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/888de04c27a2480ea720f2a914e7052c.glb) |
| [Zucchini](https://huggingface.co/datasets/nvidia/simready-assets/tree/main/food_produce_zucchini_a01) | NVIDIA | 63,308 | 2,048 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/simready-food_produce_zucchini_a01.glb) |
| [Cucumber](https://huggingface.co/datasets/nvidia/simready-assets/tree/main/food_produce_cucumber_a01) | NVIDIA | 4,998 | 2,048 px | [GLB](https://pub-da56e9d607b24519a815698ff4e9020f.r2.dev/glb/simready-food_produce_cucumber_a01.glb) |
