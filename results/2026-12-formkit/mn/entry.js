import { Collection, DataApi } from '@mnjs/data';
import { attachFormKit } from '@mnjs/formkit';
import { html } from '@mnjs/html';
import HtmlDomApi from '@mnjs/html/marionette';
import { Behavior, CollectionView, Region, View, setDataApi, setDomApi } from 'marionette';
import { names,panels,history } from '../domain.js';
setDomApi(HtmlDomApi);
setDataApi(DataApi);
const appOf = view => view.getOption('app');

// This native fieldset property disables the entire control subtree without
// replacing attached child Views or losing live FormKit node identity.
const BusyFieldset = Behavior.extend({
  onBusyChange(busy) { this.view.el.querySelector('fieldset').disabled=busy; },
});
const Details=View.extend({
  tagName:'section',
  attributes:{'aria-label':'Equipment details'},
  template:()=>html`<div class="asset"></div><div class="condition"></div><div class="note"></div>`,
  regions:{asset:'.asset',condition:'.condition',note:'.note'},
  onRender(){
    const app=appOf(this), form=this.getOption('form');
    this.showChildView('asset',form.field({
      type:'text',name:'asset',label:'Asset code',modelValue:app.get().asset,
      onInput:value=>app.send('asset',String(value??''))
    }));
    this.showChildView('condition',new Condition({app}));
    this.sync(app.get(),{});
  },
  sync(s,prev) {
    if(s.result!==prev.result) this.getChildView('condition').render();
    const current=this.getChildView('note');
    if(s.result==='normal'){
      if(current)this.getRegion('note').empty();
    }else if(current){
      if(s.note!==prev.note) current.updateField({modelValue:s.note});
    }else{
      const app=appOf(this);
      this.showChildView('note',this.getOption('form').field({
        type:'text',name:'note',label:'Repair note',validation:'required',modelValue:s.note,
        onInput:value=>app.send('note',String(value??''))
      }));
    }
  }
});
const Condition=View.extend({
  templateContext(){return {result:appOf(this).get().result};},
  template:({result})=>html`<label>Condition <select .value=${result}>
    <option value="normal">Normal</option><option value="repair">Needs repair</option>
  </select></label>`,
  events:{'change select':'change'},
  change(e){appOf(this).send('result',e.target.value);}
});
const Reading=View.extend({
  attributes(){return {'data-row-id':this.model.id};},
  regions:{field:'.field'},
  template:()=>html`<div class="field"></div><button type="button">Remove</button>`,
  events:{'click button':'removeReading'},
  modelEvents:{'change:reading':'syncReading'},
  onRender(){
    const app=appOf(this), scope=this.getOption('form');
    this.showChildView('field',scope.field({
      type:'text',name:this.model.id,label:'Reading',modelValue:this.model.get('reading'),
      validation:'required',validationVisibility:'live',validationMessages:{required:'Enter a reading'},
      onInput:value=>app.send('edit',String(value??''),this.model.id)
    }));
  },
  syncReading(){this.getChildView('field').updateField({modelValue:this.model.get('reading')});},
  focusReading(){this.getChildView('field').el.querySelector('input')?.focus();},
  removeReading(){this.triggerMethod('reading:remove',this.model.id);}
});
const Readings=CollectionView.extend({
  childView:Reading,
  childViewOptions(){return { app:appOf(this), form:this.getOption('form') };},
  childViewEvents:{'reading:remove':'removeReading'},
  focusReading(id){
    this.children.findByModel(this.collection.get(id))?.focusReading();
  },
  removeReading(id){
    const app=appOf(this), rows=app.get().rows;
    const index=rows.findIndex(row=>row.id===id);
    const neighbor=rows[index+1]??rows[index-1];
    app.send('remove',undefined,id);
    if(neighbor)this.focusReading(neighbor.id);
    else this.triggerMethod('readings:empty');
  },
});
const Measurements=View.extend({
  tagName:'section',
  attributes:{'aria-label':'Readings'},
  regions:{rows:'.rows'},
  template:()=>html`<div class="rows"></div><button class="add-reading" type="button">Add reading</button>`,
  ui:{addReading:'.add-reading'},
  events:{'click @ui.addReading':'addReading'},
  childViewEvents:{'readings:empty':'focusAddReading'},
  initialize(){this.collection=new Collection(appOf(this).get().rows);},
  onRender(){
    const children=new Readings({collection:this.collection,app:appOf(this),form:this.getOption('form')});
    this.showChildView('rows',children);
  },
  addReading(){
    const app=appOf(this);
    app.send('add');
    this.getChildView('rows').focusReading(app.get().rows.at(-1).id);
  },
  focusAddReading(){this.getUI('addReading')[0].focus();},
  sync(s,prev){
    if(s.rows===prev.rows)return;
    const ids=new Set(s.rows.map(r=>r.id));
    for(const model of this.collection) if(!ids.has(model.id)){this.collection.remove(model);break;}
    for(const row of s.rows) {
      const m=this.collection.get(row.id);
      if(m)m.set('reading',row.reading);
      else this.collection.add(row);
    }
  },
  onDestroy(){this.collection.destroy();}
});
const Review=View.extend({
  tagName:'section',
  attributes:{'aria-label':'Review record'},
  templateContext(){const s=appOf(this).get();return {count:s.rows.length,followup:s.kind==='followup'};},
  template:({count,followup})=>html`<p>${count} readings</p>${followup?html`
    <section aria-label="Repair history"><h2>Repair history</h2><ul>${history.map(r=>html`<li>${r.summary}: ${r.result}</li>`)}</ul></section>`:null}
    <button type="submit">Submit record</button>`,
});
const Steps=View.extend({
  tagName:'nav',attributes:{'aria-label':'Steps'},
  templateContext(){return {panel:appOf(this).get().panel};},
  template:({panel})=>html`${panels.map((label,i)=>html`<button type="button" aria-current=${panel===i?'step':'false'} data-panel=${i}>${label}</button>`)}`,
  events:{'click button':'choose'},
  choose(e){this.triggerMethod('panel:choose',Number(e.target.dataset.panel));}
});
const Form=View.extend({
  tagName:'form', attributes:{novalidate:''}, behaviors:[BusyFieldset],
  regions:{steps:'.steps',content:'.content'},
  template:()=>html`<fieldset><legend>Record</legend><div class="steps"></div><div class="content"></div>
    <button type="button" class="save">Save draft</button><button type="button" class="reopen">Reopen draft</button></fieldset>`,
  events:{'click .save':'save','click .reopen':'reopen',submit:'submit'},
  childViewEvents:{'panel:choose':'choose'},
  initialize(){
    const app=appOf(this);
    this.form=attachFormKit(this,{formProps:{id:'equipment-root',incompleteMessage:false},onSubmit:()=>app.submit()});
  },
  onRender(){
    this.showChildView('steps',new Steps({app:appOf(this)}));
    this.showPanel();
  },
  showPanel(){
    const app=appOf(this);
    const Panel=[Details,Measurements,Review][app.get().panel];
    this.showChildView('content',new Panel({app,form:this.form}));
  },
  sync(s,prev){
    if(s.panel!==prev.panel){this.getChildView('steps').render();this.showPanel();}
    else this.getChildView('content').sync?.(s,prev);
    if(s.busy!==prev.busy)this.triggerMethod('busy:change',s.busy);
  },
  async settled(action){
    await this.form.whenPendingEditsSettled();
    if(!this.isDestroyed()&&!appOf(this).get().busy)return action();
  },
  choose(i){return this.settled(()=>appOf(this).send('panel',i));},
  save(){return this.settled(()=>appOf(this).save());},
  reopen(){return this.settled(()=>appOf(this).open(appOf(this).get().kind));},
  submit(e){return this.form.submit(e);}
});
const Header=View.extend({
  templateContext(){const s=appOf(this).get();return {heading:names[s.kind],busy:s.busy};},
  template:({heading,busy})=>html`<nav aria-label="Forms">${Object.entries(names).map(([kind,name])=>html`
    <button type="button" data-kind=${kind} ?disabled=${busy}>${name}</button>`)}</nav><h1>${heading}</h1>`,
  events:{'click button':'open'},
  open(e){this.triggerMethod('form:open',e.target.dataset.kind);}
});
const Status=View.extend({
  tagName:'p',attributes:{role:'status'},
  templateContext(){return {status:appOf(this).get().status};},
  template:({status})=>html`${status}`,
});
const Workspace=View.extend({
  regions:{header:'.header',form:'.form',status:'.status'},
  template:()=>html`<div class="header"></div><div class="form"></div><div class="status"></div>`,
  childViewEvents:{'form:open':'open'},
  onRender(){
    const app=appOf(this);
    this.state=app.get();
    this.showChildView('header',new Header({app}));
    this.showChildView('status',new Status({app}));
    this.showChildView('form',new Form({app}));
  },
  onAttach(){this.unsubscribe=appOf(this).subscribe(()=>this.sync());},
  onBeforeDetach(){this.unsubscribe?.();},
  open(kind){return this.getChildView('form').settled(()=>appOf(this).open(kind));},
  sync(){
    const app=appOf(this),s=app.get(),prev=this.state; this.state=s;
    if(prev.kind!==s.kind || prev.busy!==s.busy)this.getChildView('header').render();
    if(prev.kind!==s.kind || prev.status!==s.status)this.getChildView('status').render();
    if(prev.revision!==s.revision)this.showChildView('form',new Form({app}));
    else this.getChildView('form').sync(s,prev);
  }
});
export function mount(el,app){
  const region=new Region({el});
  region.show(new Workspace({app}));
  return ()=>region.destroy();
}
