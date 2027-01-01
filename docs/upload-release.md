# Upload a Felt Friends release candidate

Use the verified version in `asset-release.json`. Version 1.0.0-rc.2 supersedes 1.0.0-rc.1 for the corn update.
Follow the [release checklist](release-plan.md) to rebuild under a new version and push the matching commit.

The [installation guide](install-library.md) grants no additional license for original contributions.
Before offering reuse, resolve those rights and check source notices. If the terms change, update the packaged instructions before building.
Test the extracted library in Blender 5.3. Record the results and attribution in the release notes.

## Check the candidate

Run each authorized block in order from the repository root in one new Bash session. Stop on any failure.
Include the library ZIP, all numbered model archives, the manifest and the checksum file.

```bash
set -euo pipefail
repo=sarinali/felt-friends
sha=$(git rev-parse HEAD)
version=$(node -p 'require("./asset-release.json").version')
tag="v$version"
dir="releases/$version"
files=("$dir/felt-friends-$version-library.zip" "$dir"/felt-friends-"$version"-models-*.zip
       "$dir/manifest.json" "$dir/SHA256SUMS")
check_candidate() {
  test "$(git rev-parse HEAD)" = "$sha"
  git diff --quiet "$sha" --
  git show "$sha:asset-release.json" | cmp - asset-release.json
  test "$(gh api "repos/$repo/commits/main" --jq .sha)" = "$sha"
  npm run release:verify
  test "$(node -p 'Object.keys(require("./asset-release.json").archives).length')" = "$((${#files[@]} - 2))"
  for file in "${files[@]}"; do
    test -s "$file"
    test "$(wc -c < "$file")" -lt 2147483648
  done
}
check_candidate
npm run verify
check_candidate
test "$(gh api "repos/$repo" --jq .permissions.push)" = true
tags=$(gh api --paginate "repos/$repo/tags" --jq '.[].name')
releases=$(gh api --paginate "repos/$repo/releases" --jq '.[].tag_name')
if printf '%s\n' "$tags" "$releases" | grep -Fx "$tag"; then
  echo 'Existing tag or release. Inspect it before continuing.' >&2
  exit 1
fi
printf 'Candidate %s at %s\n' "$tag" "$sha"
```

## Stage a draft after authorization

The [GitHub CLI](https://cli.github.com/manual/gh_release_create) targets the checked commit.
[Drafts](https://docs.github.com/en/rest/releases/releases) are visible to users with push access.
GitHub requires each [release asset](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) to be smaller than 2 GiB.

```bash
check_candidate
gh release create "$tag" -R "$repo" --draft --prerelease --target "$sha" \
  --title "Felt Friends $version" \
  --notes "Install the library ZIP in Blender. The numbered ZIPs contain editable conversions. [Credits](https://github.com/$repo/blob/$sha/CREDITS.md)." \
  "${files[@]}"
```

If an upload fails, inspect the draft. Use [gh release upload](https://cli.github.com/manual/gh_release_upload) only for missing files.
Never overwrite an existing asset or move a tag to repair a mismatch.

## Check the draft

Compare all local files with GitHub's [asset records](https://docs.github.com/en/rest/releases/assets).
If a digest is missing, stop and compare a downloaded copy before release.

```bash
check_candidate
gh api --paginate "repos/$repo/releases" --jq ".[] | select(.tag_name == \"$tag\")" |
python3 -c '
import hashlib, json, pathlib, sys
r = json.load(sys.stdin)
if not (r["draft"] and r["prerelease"] and r["target_commitish"] == sys.argv[1]):
    sys.exit("Wrong release state or commit")
files = [pathlib.Path(p) for p in sys.argv[2:]]
assets = r["assets"]
if sorted(a["name"] for a in assets) != sorted(p.name for p in files):
    sys.exit("Unexpected asset list")
for p in files:
    a = next(a for a in assets if a["name"] == p.name)
    with p.open("rb") as f:
        h = hashlib.sha256()
        for block in iter(lambda: f.read(1048576), b""):
            h.update(block)
    if (a["state"], a["size"], a.get("digest")) != ("uploaded", p.stat().st_size, "sha256:" + h.hexdigest()):
        sys.exit("Check upload: " + p.name)
print(r["html_url"])' "$sha" "${files[@]}"
```

## Publish only with approval

Complete the notes in the draft. Repeat the draft check immediately before publication.
Confirm that the proposed tag is still unused. [Publishing](https://cli.github.com/manual/gh_release_edit) makes the prerelease public.
[Download](https://cli.github.com/manual/gh_release_download) the assets into a new directory and compare all files.

```bash
check_candidate
tags=$(gh api --paginate "repos/$repo/tags" --jq '.[].name')
if grep -Fx "$tag" <<< "$tags"; then exit 1; fi
gh release edit "$tag" -R "$repo" --draft=false --prerelease --latest=false --target "$sha"
test "$(gh api "repos/$repo/commits/$tag" --jq .sha)" = "$sha"
download=$(mktemp -d)
gh release download "$tag" -R "$repo" --dir "$download"
for file in "${files[@]}"; do cmp "$file" "$download/${file##*/}"; done
(cd "$download" && shasum -a 256 -c SHA256SUMS)
```

The library ZIP works with Blender's Asset Browser directly after extraction.
[Blendkit](https://www.blendkit.com/docs/licenses/) offers CC0 and Royalty Free. Review separately cleared assets before listing there.
