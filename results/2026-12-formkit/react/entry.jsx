import React,{memo,useCallback,useId,useLayoutEffect,useRef,useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import {FormKit,FormKitProvider,defaultConfig} from '@formkit/react';
import {names,panels,history} from '../domain.js';

const ReadingRow = memo(function ReadingRow({row,app,inputId,remove}) {
  const edit = useCallback(value=>app.send('edit',String(value??''),row.id),[app,row.id]);
  return <div data-row-id={row.id}>
    <FormKit id={inputId} type="text" name={row.id} label="Reading" modelValue={row.reading}
      validation="required" validationVisibility="live" validationMessages={{required:'Enter a reading'}}
      onUpdateModelValue={edit}/>
    <button type="button" onClick={()=>remove(row.id)}>Remove</button>
  </div>;
});

function ReadingList({rows,app,settled}) {
  const prefix=useId(), addButton=useRef(null), pendingFocus=useRef(null);

  useLayoutEffect(()=>{
    if (!pendingFocus.current || !addButton.current) return;
    const {added,id:requestedId}=pendingFocus.current;
    const id=added?rows.at(-1)?.id:requestedId;
    pendingFocus.current=null;
    const target=id?addButton.current.ownerDocument.getElementById(`${prefix}-${id}`):addButton.current;
    target?.focus();
  },[prefix,rows]);

  function add() {
    if (app.get().busy) return;
    pendingFocus.current={added:true};
    app.send('add');
  }

  const remove=useCallback(id=>settled(()=>{
    const current=app.get().rows;
    const index=current.findIndex(row=>row.id===id);
    // The user could have left Measurements while an input was settling.
    if (index<0 || !addButton.current) return;
    pendingFocus.current={id:current[index+1]?.id??current[index-1]?.id};
    app.send('remove',undefined,id);
  }),[app,settled]);

  return <section aria-label="Readings">
    {rows.map(row=><ReadingRow key={row.id} row={row} app={app}
      inputId={`${prefix}-${row.id}`} remove={remove}/>)}
    <button ref={addButton} type="button" onClick={add}>Add reading</button>
  </section>;
}
function Equipment({app}) {
  const s=useSyncExternalStore(app.subscribe,app.get), node=useRef();
  const settled=useCallback(async action=>{
    const form=node.current;
    await form?.settled;
    if (form===node.current && !app.get().busy) return action();
  },[app]);
  return <div>
    <nav aria-label="Forms">{Object.entries(names).map(([kind,label])=>
      <button type="button" key={kind} disabled={s.busy} onClick={()=>settled(()=>app.open(kind))}>{label}</button>)}</nav>
    <h1>{names[s.kind]}</h1>
    <FormKit key={s.revision} id="equipment-root" type="form" ref={node} actions={false} onSubmit={app.submit}>
      <fieldset disabled={s.busy}><legend>Record</legend>
        <nav aria-label="Steps">{panels.map((label,i)=><button type="button" key={label} aria-current={s.panel===i?'step':undefined} onClick={()=>settled(()=>app.send('panel',i))}>{label}</button>)}</nav>
        {s.panel===0 ? <section aria-label="Equipment details">
          <FormKit type="text" name="asset" label="Asset code" modelValue={s.asset} onUpdateModelValue={value=>app.send('asset',String(value??''))} />
          <label>Condition <select value={s.result} onChange={e=>app.send('result',e.target.value)}>
            <option value="normal">Normal</option><option value="repair">Needs repair</option>
          </select></label>
          {s.result==='repair'&&<FormKit type="text" name="note" label="Repair note" validation="required" modelValue={s.note} onUpdateModelValue={value=>app.send('note',String(value??''))}/>}
        </section> : s.panel===1 ? <ReadingList rows={s.rows} app={app} settled={settled}/> : <section aria-label="Review record">
          <p>{s.rows.length} readings</p>
          {s.kind==='followup'&&<section aria-label="Repair history"><h2>Repair history</h2><ul>{history.map(r=><li key={r.id}>{r.summary}: {r.result}</li>)}</ul></section>}
          <button type="submit">Submit record</button>
        </section>}
        <button type="button" onClick={()=>settled(app.save)}>Save draft</button>
        <button type="button" onClick={()=>settled(()=>app.open(s.kind))}>Reopen draft</button>
      </fieldset>
    </FormKit>
    <p role="status">{s.status}</p>
  </div>;
}
export function mount(el,app) {
  const root=createRoot(el);
  root.render(<FormKitProvider config={defaultConfig}><Equipment app={app}/></FormKitProvider>);
  return ()=>root.unmount();
}
