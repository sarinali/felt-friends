# Asset changes

Follow [the release checklist](docs/release-plan.md) when changing the active asset catalog, meshes, Blender files, poses, credits, or exporter.

- Use the catalog to select assets. Keep historical files outside new bundles.
- Run `npm run release:check` after editing. If inputs changed, build a complete candidate under a new version.
- Run `npm run verify` and `npm run release:verify` before marking the bundle complete.
- Commit the generated `asset-release.json` with the changes. Never edit its checksums manually.
- Keep ZIPs in the ignored `releases/` folder. Present the downloads and flag any unresolved license or installation checks.
- Keep publication separate from local builds. Publish only when the user authorizes a release.
