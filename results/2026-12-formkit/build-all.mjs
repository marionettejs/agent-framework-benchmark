import { mkdir, writeFile } from 'node:fs/promises';
import { bundle, renderers } from './build.mjs';
const results={};
await mkdir('dist',{recursive:true});
for (const id of Object.keys(renderers)) {
  const {code,metrics}=await bundle(id);
  if(metrics.formKitCoreModules!==1) throw Error(id+' must bundle exactly one FormKit Core module');
  results[id]=metrics;
  await writeFile('dist/'+id+'.js',code);
}
await writeFile('dist/build.json',JSON.stringify(results,null,2)+'\n');
console.log(results);
