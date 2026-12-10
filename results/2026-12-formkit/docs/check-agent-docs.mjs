import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const lock = JSON.parse(read('package-lock.json'))
const exact = (pkg, version) => {
  const local = 'node_modules/' + pkg
  assert.equal(lock.packages[local]?.version, version, pkg + ' lockfile version')
  assert.equal(JSON.parse(read(local + '/package.json')).version, version, pkg + ' installed version')
}

const packages = {
  vue: '3.5.46',
  '@vue/runtime-core': '3.5.46',
  react: '19.3.1',
  'react-dom': '19.3.1',
  marionette: '5.2.0',
  '@mnjs/html': '1.0.0',
  '@mnjs/formkit': '0.2.0',
  '@formkit/core': '2.10.0',
  '@formkit/vue': '2.10.0',
  '@formkit/react': '2.10.0',
}
for (const [pkg, version] of Object.entries(packages)) exact(pkg, version)

const verify = (path, tokens) => {
  const source = read('node_modules/' + path)
  for (const token of tokens) assert.ok(source.includes(token), path + ' missing ' + token)
  console.log(path + ': ' + tokens.join(', '))
}

verify('@vue/runtime-core/dist/runtime-core.d.ts', ['onMounted', 'onUnmounted'])
verify('@formkit/vue/dist/index.d.mts', ['FormKit', 'defaultConfig'])
verify('react-dom/README.md', ['react-dom/client', 'createRoot'])
verify('@formkit/react/dist/index.d.mts', ['FormKit', 'FormKitProvider'])
verify('@mnjs/html/README.md', ['HtmlDomApi'])
verify('@mnjs/formkit/readme.md', ['FormKit'])
verify('@formkit/core/dist/index.d.mts', ['FormKitNode', 'settled'])
verify('marionette/skills/marionette/SKILL.md', ['name: marionette'])
const manifest = JSON.parse(read('node_modules/marionette/docs-manifest.json'))
assert.equal(manifest.packageVersion, packages.marionette)
assert.equal(manifest.sourceDirty, false)
const region = execFileSync(
  process.execPath,
  ['node_modules/marionette/skills/marionette/scripts/docs.mjs',
    '--project', '.', '--page', 'docs/api/region.md', '--section', 'Showing a View'],
  { cwd: root, encoding: 'utf8' }
)
assert.match(region, /Showing a View/i)
assert.match(region, /show\(view, options/)
assert.match(region, /takes ownership of the incoming View/)
console.log('Marionette ' + manifest.packageVersion + ' Region.show; source revision ' + manifest.sourceRevision)
