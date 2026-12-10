import { build } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('.', import.meta.url));
export const renderers = { vue: 'vue/entry.js', react:'react/entry.jsx', mn:'mn/entry.js' };
const sha = input => createHash('sha256').update(input).digest('hex');

export async function bundle(id) {
  const entry = resolve(root, renderers[id]);
  const result = await build({
    root, configFile: false, mode: 'production',
    plugins: id === 'vue' ? [vue()] : [],
    resolve: {
      alias: { '__renderer__': entry },
      dedupe: ['@formkit/core','@formkit/inputs','@formkit/validation','vue','react','react-dom','marionette','@mnjs/html','@mnjs/data'],
    },
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    logLevel:'warn',
    build: { write:false, lib: { entry:resolve(root,'page.js'), formats:['iife'], name:'EquipmentStudy' } },
  });
  const files = result[0].output;
  const chunk = files.find(f => f.type==='chunk');
  const code = chunk.code;
  const ids = chunk.moduleIds;
  const coreModules = ids.filter(i => /node_modules\/@formkit\/core\/dist\//.test(i));
  const modules = ids.filter(id => id.includes('/node_modules/'))
    .map(id => id.split('/node_modules/').at(-1))
    .sort();
  const engines = {
    vue: modules.some(id => /^(vue|@vue\/(runtime-dom|runtime-core)|@formkit\/vue)\//.test(id)),
    react: modules.some(id => /^(react|react-dom|@formkit\/react)\//.test(id)),
    mn: modules.some(id => /^(marionette|@mnjs\/(formkit|html|data))\//.test(id)),
  };
  if (Object.keys(engines).filter(arm => engines[arm]).join() !== id) {
    throw Error(id + ' invalid renderer graph: ' + JSON.stringify(engines));
  }
  return { code, metrics: { raw:Buffer.byteLength(code), gzip:gzipSync(code,{level:9}).length,
    brotli:brotliCompressSync(code,{params:{[constants.BROTLI_PARAM_QUALITY]:11}}).length, sha256:sha(code), formKitCoreModules:coreModules.length,engines,modules } };
}
