# Figma tools

Read-only Figma REST tools for DSH. The plugin is Host-only and exposes two model-facing tools to every session in the current profile after installation.

## Tools

### `figma_get_nodes`

Fetches one or more Figma node subtrees and saves the complete raw JSON in the current session workspace. Returns the raw file path plus compact node name, type, and size metadata.

```json
{
  "fileKey": "UrloHnvgONfs3XkLdOmmaX",
  "nodeIds": ["39501:3516"],
  "outputDir": ".figma-export"
}
```

- `fileKey` is the key in the Figma file URL.
- `nodeIds` accepts `39501:3516` or the URL form `39501-3516`.
- `outputDir` is optional and must stay inside the current session workspace. Default: `<workspace>/.figma-export`.
- Raw JSON is written to `<outputDir>/figma/<fileKey>/nodes/nodes-<digest>.json`.
- Use `read` on the returned `filePath` for deeper layer, text, geometry, and style data. The tool result itself stays compact.

### `figma_export_images`

Exports requested nodes as images and saves the files inside the workspace.

```json
{
  "fileKey": "UrloHnvgONfs3XkLdOmmaX",
  "nodeIds": ["39501:3516"],
  "format": "png",
  "scale": 2,
  "outputDir": ".figma-export"
}
```

- `format`: `png` (default), `jpg`, `jpeg`, `svg`, or `pdf`.
- `scale`: `0.01` to `4`, default `2`.
- Images are written to `<outputDir>/figma/<fileKey>/images/`.
- Per-node export failures are returned in `errors` without aborting successful nodes.

## Credentials

Both tools need a Figma Personal Access Token with `file_content:read` scope. The token is resolved at call time in this order:

1. The DSH credential reference `FIGMA_TOKEN` (for example, stored in the local credentials UI/store).
2. The `FIGMA_TOKEN` environment variable of the DSH process.
3. On Windows, the `FIGMA_TOKEN` variable in the current user or machine environment registry. This fallback lets sessions that started before a machine-level variable was registered still resolve it.

The token is sent only to `api.figma.com` as `X-Figma-Token`; it is never written to plugin files, workspace output, tool output, or logs.

## Workspace and network behavior

- Output paths are restricted to the current session workspace obtained from DSH's working-directory service. Calls without an Agent fall back to the Host process working directory.
- HTTPS requests use `HTTPS_PROXY` / `https_proxy` / `ALL_PROXY` when present. On Windows, when those variables are absent, the plugin reads the current user's WinINET manual proxy settings (`ProxyEnable` and `ProxyServer`) and uses an HTTP CONNECT tunnel; this keeps the plugin working in setups where the DSH process was launched before a proxy environment variable existed.
- Requests have a 90-second per-request timeout and retry 429/5xx responses up to three times with exponential backoff and `Retry-After` support.
- No persistent cache is served: each call retrieves current Figma state and overwrites the deterministic file for the same `fileKey` and `nodeIds`.
- The plugin only reads from Figma. It does not edit the design, create comments, or change Figma share permissions.

## Install

After the package is published and listed in a DSH plugin index, enable **Custom plugin indexes** under **Plugins -> Experimental plugins**, add the index source, then install `dsh-plugin-figma-tools` from **Discover**.

For local development, add this directory as a local bundle through DSH's plugin manager. The npm package and Git-release commands are documented in [RELEASE.md](RELEASE.md).

## Examples

```text
Use figma_get_nodes with fileKey UrloHnvgONfs3XkLdOmmaX and nodeIds ["39501:3516"].
Use figma_export_images for node 39513:5092 at 2x PNG.
```
