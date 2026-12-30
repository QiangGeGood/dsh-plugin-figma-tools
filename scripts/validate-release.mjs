import { access, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))

function fail(message) {
  console.error(`release validation failed: ${message}`)
  process.exitCode = 1
}

if (!manifest.name || manifest.name.startsWith('@local/')) fail('package name must be a publishable unique name')
if (manifest.private) fail('package.json must not set "private": true')
if (!/^\d+\.\d+\.\d+(?:[-+].+)?$/.test(manifest.version ?? '')) fail('version must be valid SemVer')
if (!manifest.license) fail('license is required')
if (!manifest.dsh?.bundle?.patch) fail('dsh.bundle.patch is required')
if (!manifest.engines?.dsh) fail('engines.dsh is required')

const requiredFiles = [
  'index.js',
  'cordis.patch.yml',
  'icon.svg',
  'README.md',
  'LICENSE',
  'locale/en.json',
  'locale/zh.json',
  'market/index.json',
  'market/icons/figma-tools.svg',
]
for (const relative of requiredFiles) {
  const target = path.join(root, relative)
  try {
    await access(target)
    const info = await stat(target)
    if (!info.isFile() || info.size === 0) fail(`${relative} must be a non-empty file`)
  } catch {
    fail(`missing ${relative}`)
  }
}

for (const locale of ['locale/en.json', 'locale/zh.json']) {
  try {
    const document = JSON.parse(await readFile(path.join(root, locale), 'utf8'))
    if (!document?.meta?.title || !document?.meta?.description) fail(`${locale} needs meta.title and meta.description`)
  } catch (error) {
    fail(`${locale} is not valid JSON: ${error.message}`)
  }
}

try {
  const patch = await readFile(path.join(root, 'cordis.patch.yml'), 'utf8')
  if (!patch.includes(`name: ${manifest.name}`)) {
    fail(`cordis.patch.yml must reference ${manifest.name}`)
  }
} catch (error) {
  fail(`cannot read cordis.patch.yml: ${error.message}`)
}

try {
  const index = JSON.parse(await readFile(path.join(root, 'market/index.json'), 'utf8'))
  const entry = index.plugins?.find((plugin) => plugin.name === manifest.name)
  if (!entry || !entry.versions?.some((item) => item.version === manifest.version)) {
    fail('market/index.json must contain the current package name and version')
  }
} catch (error) {
  fail(`cannot read market/index.json: ${error.message}`)
}

try {
  const icon = await readFile(path.join(root, 'icon.svg'), 'utf8')
  if (!icon.trimStart().startsWith('<svg')) fail('icon.svg is not an SVG document')
} catch (error) {
  fail(`cannot read icon.svg: ${error.message}`)
}

if (!process.exitCode) console.log(`release package validation passed: ${manifest.name}@${manifest.version}`)
