# Viewer development

Use Node.js 22.22.3 or a newer version with native TypeScript support. Run commands from the repository root.

1. Install the pinned dependencies with `npm ci`.
2. Edit the TypeScript modules in `viewer/`.
3. Run `npm run format`.
4. Run `npm run verify`.
5. If Chrome is installed, run `npm run test:browser`.

The browser tests start temporary local servers. The converter test uses [Feltify](../tools/feltify/README.md) and a temporary folder.

## Checks

| Command | Scope |
| --- | --- |
| `npm run build` | Strict TypeScript, lint rules, and the production build |
| `npm test` | Model paths, credits, animation, mesh data, file delivery, and bundle size |
| `npm run verify` | Build, tests, sample conversion, and formatting |
| `npm run test:faces` | Expressions on all characters |
| `npm run test:browser` | Naming, links, keyboard input, credits, and mobile layout in Chrome |

Keep the built files in `dist/` with the source changes. This lets people run the viewer without installing development tools.

## Add a character

Use the [typed catalog](../viewer/catalog.ts) and its imported lists. Keep existing IDs stable because motion and facial placement depend on them.
Use the same slug for the Blender file, web mesh, and credit record.
After a catalog change, run `npm run models` to update the [index](models.md).

## Performance

The test suite limits built JavaScript to 5.2 MB before compression. This allows about 5% growth over the first TypeScript build.
Review the cause of an increase before changing this limit. The separate walnut texture and character downloads also affect load time.

The server streams files and caches assets with versioned filenames. Model files retain stable names.
The browser checks their version before reuse. An unchanged model receives an HTTP 304 response without a body.

## Asset changes

The [release checklist](release-plan.md) applies to model, catalog, credit, pose, and export changes.
The verification command compares the current inputs with the last complete bundle. It also tests archive splitting, overwrite protection and corruption detection.

## Deploy the viewer to Vercel

The [production site](https://felt-friends-nu.vercel.app/) uses a static deployment in the `nirvo/felt-friends` project.
The first two models ship with the viewer. Vercel forwards other model requests to the matching GitHub commit.
The JavaScript bundle includes the click, lift, and drop sounds.

Run `npm run verify` before committing the production build. Push the matching source, manifest and `dist/` files to GitHub.
For an authorized deployment, run these commands from the repository root with the Vercel CLI signed in.

```sh
site=$(node tools/vercel-stage.mjs) &&
  vercel link --cwd "$site" --yes --scope nirvo --project felt-friends &&
  vercel deploy --cwd "$site" --prod --yes --scope nirvo &&
  node tests/deployed.mjs
```

The staging script reads committed files only. Keep release archives and the source directory out of the upload.
GitHub pushes alone do not update this deployment.
