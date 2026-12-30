import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
const en = JSON.parse(await readFile(path.join(root, 'locale/en.json'), 'utf8'))
const zh = JSON.parse(await readFile(path.join(root, 'locale/zh.json'), 'utf8'))
const iconBase64 = (await readFile(path.join(root, 'icon.svg'))).toString('base64')

const version = manifest.version
const timestamp = process.env.PUBLISH_TIMESTAMP
  ? Number(process.env.PUBLISH_TIMESTAMP)
  : Math.floor(Date.now() / 1000)
if (!Number.isFinite(timestamp)) throw new Error('PUBLISH_TIMESTAMP must be a Unix timestamp')

let source = { type: 'npm' }
if (process.env.MARKET_GIT_URL || process.env.MARKET_GIT_COMMIT) {
  if (!process.env.MARKET_GIT_URL || !/^[0-9a-f]{40}$/i.test(process.env.MARKET_GIT_COMMIT ?? '')) {
    throw new Error('Git source requires MARKET_GIT_URL and a 40-character MARKET_GIT_COMMIT')
  }
  source = { type: 'git', url: process.env.MARKET_GIT_URL, commit: process.env.MARKET_GIT_COMMIT }
  if (process.env.MARKET_GIT_PATH) source.path = process.env.MARKET_GIT_PATH
}

const plugin = {
  name: manifest.name,
  title: { en: en.meta.title, zh: zh.meta.title },
  description: { en: en.meta.description, zh: zh.meta.description },
  // Inline data is accepted for both HTTP(S) and Git-hosted index sources.
  icon: `data:image/svg+xml;base64,${iconBase64}`,
  author: manifest.author,
  versions: [
    {
      version,
      publishTimestamp: timestamp,
      source,
      engines: { dsh: manifest.engines.dsh },
    },
  ],
}
if (manifest.homepage) plugin.homepage = manifest.homepage
if (manifest.repository?.url) {
  plugin.repository = { url: manifest.repository.url.replace(/\.git$/, '') }
}

const index = {
  format: 1,
  title: { en: 'Huorong DSH plugins', zh: '火绒 DSH 插件' },
  description: {
    en: 'Plugins published by Huorong DSH tooling.',
    zh: '火绒 DSH 工具插件集合。',
  },
  plugins: [plugin],
}

const marketDir = path.join(root, 'market')
await mkdir(path.join(marketDir, 'icons'), { recursive: true })
await copyFile(path.join(root, 'icon.svg'), path.join(marketDir, 'icons', 'figma-tools.svg'))
const serialized = `${JSON.stringify(index, null, 2)}\n`
await writeFile(path.join(root, 'index.json'), serialized, 'utf8')
await writeFile(path.join(marketDir, 'index.json'), serialized, 'utf8')
console.log(`wrote index.json and market/index.json for ${manifest.name}@${version}`)
