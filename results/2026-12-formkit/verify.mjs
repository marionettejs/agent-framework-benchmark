import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const outcomes=[];
for(const load of ['normal','large']) for(const id of ['vue','mn','react']){
  const w=new JSDOM('<main id="app"></main>',{runScripts:'outside-only',pretendToBeVisual:true,url:'http://fixture.test/?load='+load}).window;
  const d=w.document, root=d.querySelector('main');
  w.structuredClone=structuredClone;
  w.eval(await readFile('dist/'+id+'.js','utf8'));
  // A controllable transport for the busy-state regression only; the benchmark uses no delay.
  let releaseSave;
  const {app,topology,close}=w.EquipmentStudy.open(root,{
    transport: op => op==='draft' ? new Promise(resolve => { releaseSave=resolve; }) : Promise.resolve(),
  });
  const button=text=>[...root.querySelectorAll('button')].find(x=>x.textContent.trim()===text);
  const status=()=>root.querySelector('[role=status]')?.textContent.trim();
  const field=name=>[...root.querySelectorAll('label')].find(x=>x.textContent.trim()===name)?.control;
  const row=id=>root.querySelector(`[data-row-id="${id}"] input`);
  const fill=(el,value)=>{
    assert.ok(el,'field exists');
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(el,value);
    el.dispatchEvent(new w.Event('input',{bubbles:true}));
  };
  const condition=value=>{const s=root.querySelector('select');s.value=value;s.dispatchEvent(new w.Event('change',{bubbles:true}));};
  async function until(fn,why) {
    const start=Date.now();
    while(Date.now()-start<3500) {
      if(fn())return;
      await new Promise(resolve=>setTimeout(resolve,5));
    }
    throw Error(id+' '+load+' '+why+': '+root.textContent.trim().replace(/\s+/g,' ').slice(-420)+'; '+JSON.stringify(app.get()).slice(0,240));
  }
  try {
    await until(()=>field('Asset code'),'initial controls');
    await new Promise(resolve=>w.requestAnimationFrame(()=>w.requestAnimationFrame(resolve)));
    fill(field('Asset code'),'WRONG');
    await until(()=>app.get().asset==='WRONG','initial edit reaches actor');
    condition('repair');
    await until(()=>field('Repair note'),'reveal');
    fill(field('Repair note'),'Replace test fixture');
    await until(()=>app.get().note==='Replace test fixture','commit note');
    condition('normal');
    await until(()=>!field('Repair note') && app.get().note==='','hide and clear');
    condition('repair');
    await until(()=>field('Repair note')?.value==='','reveal cleared field');
    fill(field('Repair note'),'Recalibrate');
    button('Measurements').click();
    await until(()=>row('meter-2'),'switch to readings');
    const actual=topology();
    assert.ok(actual,'FormKit form root is registered');
    assert.equal(actual.type,'group');
    const n=load==='large'?30:3;
    assert.deepEqual(structuredClone(actual.children),Array.from({length:n},(_,i)=>({type:'input',name:'meter-'+(i+1),children:[]})));
    const survivor=row('meter-2');
    button('Add reading').click();
    const added='meter-'+(load==='large'?31:4);
    await until(()=>row(added),'add reading');
    root.querySelector('[data-row-id="meter-1"] button').click();
    await until(()=>!row('meter-1'),'remove reading');
    assert.equal(row('meter-2'),survivor);
    fill(row(added),'42');
    button('Save draft').click();
    await until(()=>status()==='Saving','visible pending save');
    assert.ok(button('Repair follow-up').disabled);
    assert.equal(typeof releaseSave,'function');
    releaseSave();
    await until(()=>status()==='Draft saved','save acknowledgment');
    assert.equal(app.draft('inspection').rows.at(-1).reading,'42');
    button('Review').click();
    await until(()=>button('Submit record'),'switch to review');
    assert.equal(root.querySelector('[aria-label="Repair history"]'),null);
    button('Submit record').click();
    await until(()=>status()==='Asset code must be EQ- followed by three digits','asynchronous validation');
    assert.equal(app.submitted('inspection'),undefined);
    button('Repair follow-up').click();
    await until(()=>root.querySelector('h1')?.textContent==='Repair follow-up'&&field('Asset code'),'open other form');
    assert.equal(field('Asset code').value,'');
    fill(field('Asset code'),'EQ-203');
    button('Review').click();
    await until(()=>root.querySelector('[aria-label="Repair history"]'),'follow-up history only');
    assert.equal(root.querySelectorAll('[aria-label="Repair history"] li').length,2);
    assert.equal(root.querySelector('[aria-label="Repair history"] input'),null);
    button('Submit record').click();
    await until(()=>status()==='Submitted','follow-up submit');
    assert.equal(app.submitted('followup').asset,'EQ-203');
    assert.equal(app.submitted('inspection'),undefined);
    button('Equipment inspection').click();
    await until(()=>root.querySelector('h1')?.textContent==='Equipment inspection'&&field('Asset code')?.value==='WRONG','reopen original draft');
    assert.equal(field('Repair note').value,'Recalibrate');
    fill(field('Asset code'),'EQ-111');
    button('Review').click();
    await until(()=>button('Submit record'),'review after edit');
    button('Submit record').click();
    await until(()=>status()==='Submitted','inspection submit');
    const payload=structuredClone(app.submitted('inspection'));
    assert.equal(payload.asset,'EQ-111');
    assert.equal(payload.rows.at(-1).reading,'42');
    close();
    assert.equal(root.querySelector('h1'),null);
    assert.equal(app.listeners(),0);
    outcomes.push({load,id,payload});
    console.log('PASS',load,id);
  }catch(err){console.error(err);process.exitCode=1;}
  finally {w.close();}
}
for(const load of ['normal','large']){
  const group=outcomes.filter(x=>x.load===load);
  if(group.length===3)for(const x of group.slice(1))assert.deepEqual(x.payload,group[0].payload);
}
