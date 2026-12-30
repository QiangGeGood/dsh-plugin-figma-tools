# Release process

This directory is the release working copy for `dsh-plugin-figma-tools`.

## Current distribution

- Public source repository: <https://github.com/QiangGeGood/dsh-plugin-figma-tools>
- Release tag: `v1.0.0` at commit `15300c7e7bd0d837c593c23d5e6ad0309bd09fb1`
- Install index: <https://raw.githubusercontent.com/QiangGeGood/dsh-plugin-figma-tools/main/index.json>
- The index source is pinned to that Git commit; it does not need npm.
- `awesome-dsh-plugin` eligibility: the repository was created at `2026-12-30T07:14:51Z`, so its 24-hour age gate is satisfied after `2026-12-31T07:14:51Z`.
- npm publication is not yet performed. The npm package metadata and tarball are prepared for when an npm login is available.

## Current candidate

- Package name: `dsh-plugin-figma-tools`
- Version: `1.0.0`
- License: MIT
- DSH engine range: `^0.3.0-rc.5`
- Runtime: Host-only DSH bundle; no runtime dependencies and no install scripts.
- Files published to npm are limited by `package.json#files`.

## Preflight

```powershell
npm run release:index
npm run release:validate
npm pack --dry-run
```

`release:index` regenerates `index.json` (repository root, for Git-hosted indexes) and `market/index.json` (for HTTPS static hosting) and copies the market icon. `release:validate` checks the manifest, required files, locale metadata, and icon. `prepack` runs the same validation before npm packs the package.

`npm pack --pack-destination dist` creates the installable tarball.

## Option A: public npm + community market

This needs an npm account authenticated on the publishing machine and a public GitHub repository.

1. Create a public GitHub repository and set `repository` (and optionally `homepage`) in `package.json`.
2. Commit the release candidate and tag it, for example `v1.0.0`.
3. Authenticate npm with `npm login`, then publish:

   ```powershell
   npm publish --access public
   ```

4. Verify the registry metadata and tarball before submitting to a market. The first publish of a new package name can take a short time to become installable.
5. Add the GitHub topic `dsh-plugin`.
6. Submit to a community index. For `awesome-dsh-plugin`, fork the repository, add exactly one YAML file at `data/plugins/<owner>__<repo>.yml`, and open a pull request. Do not edit generated READMEs.

   Example entry (replace `owner/repo` with the real GitHub repository):

   ```yaml
   url: https://github.com/owner/repo
   name: owner/repo
   category: tools
   description:
     en: Read Figma node trees and export frame images into the workspace.
     zh: 读取 Figma 节点树并将画板图片导出到工作区。
   ```

   The repository must declare `dsh.bundle`, be at least one day old, and be actively maintained. A tagged public GitHub repository can also be used as the source if npm publishing is not possible; an npm release is recommended.

## Option B: internal HTTPS index

For a team-hosted index, serve `market/` from an HTTPS static host:

```text
https://<internal-host>/<path>/index.json
https://<internal-host>/<path>/icons/figma-tools.svg
```

The current `market/index.json` points at the npm package. Publish the same package to the team's npm registry first, and add `"source": { "type": "npm", "registry": "https://<registry>" }` if the registry is not npmjs.org. Alternatively regenerate the index with a Git source:

```powershell
$env:MARKET_GIT_URL = 'https://gitlab.example.com/team/dsh-plugin-figma-tools'
$env:MARKET_GIT_COMMIT = '<40-hex-commit-sha>'
$env:MARKET_GIT_PATH = ''   # omit or leave empty if the package is at repository root
npm run release:index
```

For a Git-index source DSH reads `index.json` from the repository root and requires a commit-pinned 40-hex commit; a branch name is not valid. The generated icon is inline data so the same index works for both HTTPS and Git-hosted index sources.

Users then enable **Custom plugin indexes** under **Plugins -> Experimental plugins**, open **Discover**, add the index URL, and install `dsh-plugin-figma-tools`.

## Option C: Git repository as the install source

If the team does not use an npm registry, host the package in an internal GitLab/GitHub repository and build an index with a Git source as shown above. DSH installs the package at the pinned commit. For GitLab downloads through DSH, the repository must be reachable by the user's Git credentials and the index's `source.url` should be the HTTPS repository URL.

## Checks and things not to commit

- Do not commit `FIGMA_TOKEN`, npm tokens, or any credentials.
- Do not commit `dist/`, `.plugin-market-cache/`, or `node_modules/` (covered by `.gitignore`).
- Keep `engines.dsh` aligned with the supported DSH versions. If broader compatibility is verified, widen the range in both `package.json` and regenerated `market/index.json`.
- The marketplace listing is not a security review. Keep the README privacy and credential notes accurate.
