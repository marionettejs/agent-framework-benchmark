import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { readFile, mkdir, appendFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { platform, release, arch, cpus } from 'node:os';
import { createRequire } from 'node:module';
import { install } from './oracle.mjs';
const require=createRequire(import.meta.url);
const args = new Map(process.argv.slice(2).map(flag=>flag.slice(2).split('=')));
const qualify=args.has('qualify');
const number=(key,otherwise)=>Number(args.get(key)??otherwise);
const sizes=(args.get('sizes')??'3,30,300').split(',').map(Number);
const cpu=number('cpu',1), sessions=number('sessions',6);
const out=args.get('out')??`evidence/browser-${qualify?'qualify':'measure'}-${Date.now()}.ndjson`;
const orders=[['vue','mn','react'],['mn','react','vue'],['react','vue','mn'],
  ['react','mn','vue'],['vue','react','mn'],['mn','vue','react']];
if(!sizes.length || sizes.some(size=>![3,30,300].includes(size)) || !Number.isFinite(cpu) || cpu<1 ||
   !Number.isSafeInteger(sessions) || sessions<1 || new Set(sizes).size!==sizes.length)
  throw new Error('Expected --sizes=3,30,300 (or subset), --cpu=1 or greater, --sessions=positive integer');
if(!qualify && sessions%6!==0)throw new Error('Use a multiple of six sessions for exact counterbalancing at each size');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const base = new URL('../',import.meta.url);
const blobs=Object.fromEntries(await Promise.all(orders[0].map(async arm=>[arm,await readFile(new URL(`dist/${arm}.js`,base))])));
const manifest=JSON.parse(await readFile(new URL('package.json',base),'utf8'));
const lock=await readFile(new URL('package-lock.json',base),'utf8');
const doc='<!doctype html><meta charset=utf-8><title>Equipment Lab</title><link rel=stylesheet href=/style.css><main></main><script src=/bundle.js></script>';
const css='body{font:16px system-ui;margin:24px}main{max-width:960px}nav{display:flex;gap:12px}label{display:block}button{margin:4px}input{margin:2px}section{margin:8px 0}[data-row-id]{display:flex;align-items:center;gap:12px}';
const path=process.env.CHROMIUM_PATH;
if(!path)throw new Error('Set CHROMIUM_PATH to the pinned Chromium headless-shell binary');
const { chromium } = await import('playwright');
const playwrightVersion=require('playwright/package.json').version;
if(playwrightVersion!=='1.65.1')throw new Error(`Expected Playwright 1.65.1, got ${playwrightVersion}`);
let activeArm;
const server=createServer((req,res)=>{
  const routes={
    '/':['text/html; charset=utf-8',doc],
    '/style.css':['text/css; charset=utf-8',css],
    '/bundle.js':['text/javascript; charset=utf-8',blobs[activeArm]]
  };
  const route=routes[req.url];
  if(!route){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':route[0],'Cache-Control':'no-store'}).end(route[1]);
});
await mkdir(dirname(out),{recursive:true});
await writeFile(out,'',{flag:'wx'});
const record=record=>appendFile(out,JSON.stringify(record)+'\n');
await record({type:'inputs',mode:qualify?'qualification':'measurement',sizes,cpu,sessions:qualify?1:sessions,
  node:process.version,playwright:playwrightVersion,chromeSha256:sha(await readFile(path)),
  host:{platform:platform(),release:release(),arch:arch(),cpu:cpus()[0]?.model, logicalCPUs:cpus().length},
  packages:manifest.dependencies,packageLockSha256:sha(lock),
  bundles:Object.fromEntries(Object.entries(blobs).map(([key,bytes])=>[key,{sha256:sha(bytes),bytes:bytes.length}])),
  runnerSha256:sha(await readFile(new URL('./run.mjs',import.meta.url))),
  oracleSha256:sha(await readFile(new URL('./oracle.mjs',import.meta.url))),
  htmlSha256:sha(doc),cssSha256:sha(css),viewport:{width:1280,height:900},timeoutMs:10000});
await new Promise((resolve,reject)=>{
  server.once('error',reject);
  server.listen(0,'127.0.0.1',resolve);
});
const url=`http://127.0.0.1:${server.address().port}`;
async function sample(arm,size,session,orderIndex,position) {
  activeArm=arm;
  const key={type:'sample',arm,size,session,orderIndex,position};
  let browser,page,step='launch',browserVersion,marks={},negativeControls, diagnostic;
  const pageErrors=[], externalRequests=[];
  try {
    browser=await chromium.launch({executablePath:path,chromiumSandbox:true,headless:true});
    browserVersion=browser.version();
    page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    page.on('pageerror',err=>pageErrors.push(err.message));
    await page.route('**/*',route=>{
      const destination=new URL(route.request().url());
      if(destination.origin===url)return route.continue();
      externalRequests.push(destination.origin);
      return route.abort();
    });
    if(cpu!==1) {
      const cdp=await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});
    }
    step='preload';
    await page.goto(url,{waitUntil:'load'});
    await page.evaluate(install);
    const done=name=>page.waitForFunction(name=>window.witness.done(name),name,{polling:25});
    const verify=name=>page.evaluate(name=>window.witness.verify(name),name);
    const armMark=(key,event,button)=>page.evaluate(([key,event,button])=>window.witness.arm(key,event,button),[key,event,button]);
    const button=(name)=>page.getByRole('button',{name,exact:true});
    const reading=id=>page.locator(`[data-row-id="${id}"] input`);
    const set=value=>page.evaluate(value=>window.witness.set(value),value);
    step='open';
    await page.evaluate(size=>window.witness.open(size),size);await done(step);
    step='measurements';
    await armMark(step,'click','Measurements');await button('Measurements').click();await done(step);await verify(step);
    step='edit';
    await set('41');await armMark(step,'input');await reading('meter-1').fill('41');await done(step);await verify(step);
    step='required';
    await set('');await armMark(step,'input');await reading('meter-1').fill('');await done(step);
    step='cleared';
    await set('43');await armMark(step,'input');await reading('meter-1').fill('43');await done(step);await verify(step);
    step='add';
    await page.evaluate(()=>window.witness.add());
    await armMark(step,'click','Add reading');await button('Add reading').click();await done(step);await verify(step);
    if(qualify)negativeControls=await page.evaluate(()=>window.witness.negativeControls());
    step='settled before removal';
    await page.evaluate(()=>window.witness.settleBeforeRemove());
    step='remove';
    await page.evaluate(()=>window.witness.remove());
    await armMark(step,'click','Remove');
    await page.locator('[data-row-id="meter-1"]').getByRole('button',{name:'Remove'}).click();
    await done(step);await verify(step);
    step='immediate edit and save';
    await set('53');await armMark('save','click','Save draft');
    // Same browser task on purpose: a Playwright round-trip could allow debounce
    // to settle and hide a stale-snapshot bug. This is a correctness witness only.
    await page.evaluate(()=>{
      const input=document.querySelector('[data-row-id] input');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'53');
      input.dispatchEvent(new Event('input',{bubbles:true}));
      [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Save draft').click();
    });
    await done('save');
    step='restore';
    await button('Repair follow-up').click();
    await page.getByRole('heading',{name:'Repair follow-up',exact:true}).waitFor();
    await button('Equipment inspection').click();
    await page.getByRole('heading',{name:'Equipment inspection',exact:true}).waitFor();
    await button('Measurements').click();
    await reading('meter-2').waitFor();await verify('restored');
    step='review and submit';
    await reading('meter-'+(size+1)).fill('62');
    await page.evaluate(()=>window.witness.setLast('62'));
    await page.waitForFunction(()=>window.witness.settled(),undefined,{polling:25});
    await button('Review').click();
    await button('Submit record').waitFor();
    await verify('review');
    await armMark('submit','click','Submit record');await button('Submit record').click();await done('submit');await verify('submit');
    marks=await page.evaluate(()=>window.witness.report());
    step='teardown';
    await page.evaluate(()=>window.witness.close());
    if(pageErrors.length || externalRequests.length)throw new Error('Page errors or external network');
    await record({...key,ok:true,browser:browserVersion,marks,negativeControls});
    console.log('PASS',session,size,arm);
    return true;
  } catch(error) {
    diagnostic=await page?.evaluate(()=>window.witness?.diagnostic()).catch(()=>undefined);
    await record({...key,ok:false,browser:browserVersion,step,error:String(error),diagnostic,marks,pageErrors,externalRequests});
    console.error('FAIL',session,size,arm,step,String(error).split('\n')[0]);
    return false;
  } finally {
    await browser?.close();
  }
}
try {
  let failures=0;
  for(let s=0;s<(qualify?1:sessions);s++) {
    for(let d=0;d<sizes.length;d++){
      const di=(d+s+Math.floor(s/orders.length))%sizes.length;
      const orderIndex=(s+di)%orders.length;
      for(const [position,arm] of orders[orderIndex].entries()){
        if(!await sample(arm,sizes[di],s+1,orderIndex,position+1))failures++;
      }
    }
  }
  if(failures)process.exitCode=1;
  console.log(out);
} finally {
  server.close();
}
