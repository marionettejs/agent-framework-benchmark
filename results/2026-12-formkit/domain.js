// All asset codes, values and records are invented for this experiment.
import { createActor, fromTransition } from 'xstate';

export const names = { inspection: 'Equipment inspection', followup: 'Repair follow-up' };
export const panels = ['Equipment', 'Measurements', 'Review'];
const load = new URLSearchParams(globalThis.location?.search ?? '').get('load');
const count = load === 'stress' ? 300 : load === 'large' ? 30 : 3;
export const history = Object.freeze([
  { id: 'log-01', summary: 'Bench test completed', result: 'Stable' },
  { id: 'log-02', summary: 'Dust screen replaced', result: 'Ready' },
]);
function initial(kind) {
  return {
    asset: '', result: 'normal', note: '',
    rows: Array.from({ length: count }, (_, i) => ({ id: 'meter-' + (i+1), reading: String(10+i) })),
    serial: count, revision: 0, panel: 0, kind, status: 'Ready', busy: false
  };
}
const snapshot = ({ asset, result, note, rows }) => ({
  asset, result, note: result === 'repair' ? note : '', rows: structuredClone(rows)
});
export function makeApp({initialDrafts={}, transport=async () => {}} = {}) {
  const drafts = new Map(Object.entries(initialDrafts)), submissions = new Map();
  const restore=kind=>({ ...initial(kind), ...(drafts.has(kind) ? structuredClone(drafts.get(kind)) : {}) });
  const actor = createActor(fromTransition((s,e) => {
    switch (e.type) {
      case 'open': return { ...restore(e.kind), revision:s.revision+1 };
      case 'panel': return { ...s, panel: e.value };
      case 'asset': case 'note': return s[e.type] === e.value ? s : { ...s, [e.type]: e.value };
      case 'result': return s.result === e.value ? s : { ...s, result: e.value, note: e.value === 'normal' ? '' : s.note };
      case 'add': return { ...s, serial: s.serial+1, rows: [...s.rows, { id:'meter-'+(s.serial+1), reading:'' }] };
      case 'edit': return s.rows.some(r=>r.id===e.id&&r.reading!==e.value)
        ? { ...s, rows:s.rows.map(r=>r.id===e.id?{...r,reading:e.value}:r) } : s;
      case 'remove': return { ...s, rows:s.rows.filter(r=>r.id!==e.id) };
      case 'working': return { ...s, busy: true, status: e.value };
      case 'done': return { ...s, busy: false, status: e.value };
      default: return s;
    }
  },restore('inspection'))).start();
  const get = () => actor.getSnapshot().context;
  const send = (type,value,id)=>actor.send({type,value,id});
  async function persist(submit) {
    if (get().busy) return;
    const s=get(), data=snapshot(s);
    send('working',submit?'Submitting':'Saving');
    const started=performance.now();
    const invalidAsset=submit&&!/^EQ-\d{3}$/.test(data.asset);
    const invalidReading=submit&&(data.result==='repair'&&!data.note.trim()||data.rows.some(r=>!/^\d+(?:\.\d+)?$/.test(r.reading)));
    try {
      await transport(invalidAsset||invalidReading ? 'validate' : submit ? 'submission' : 'draft',s.kind,submit ? data : {...data,serial:s.serial});
    } catch {
      send('done','Could not save record'); return;
    }
    transportMs=performance.now()-started;
    if (invalidAsset) {
      send('done','Asset code must be EQ- followed by three digits');
      return;
    }
    if (invalidReading) {
      send('done','Complete the repair note and numeric readings');
      return;
    }
    if (submit) submissions.set(s.kind,data);
    else drafts.set(s.kind,{...data,serial:s.serial});
    send('done',submit?'Submitted':'Draft saved');
  }
  let listeners=0;
  let transportMs;
  return {
    get, send,
    subscribe(fn) {
      const sub=actor.subscribe(fn); ++listeners;
      return ()=>{sub.unsubscribe();--listeners;};
    },
    open:kind=>{if(!get().busy) actor.send({type:'open',kind});},
    save:()=>persist(false), submit:()=>persist(true),
    draft:kind=>drafts.get(kind), submitted:kind=>submissions.get(kind),
    transportMs:()=>transportMs, listeners:()=>listeners, stop:()=>actor.stop()
  };
}
