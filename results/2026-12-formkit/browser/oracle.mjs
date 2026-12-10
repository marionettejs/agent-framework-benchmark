// Runs in the browser, with no imports; Playwright serializes it into the page.
export function install() {
  const root = document.querySelector('main');
  const rows = () => [...root.querySelectorAll('[data-row-id]')];
  const row = id => rows().find(el => el.dataset.rowId===id)?.querySelector('input');
  const field = name => [...root.querySelectorAll('label')].find(el=>el.textContent.trim()===name)?.control;
  const usable = el=>!!el && !el.matches(':disabled') && el.getClientRects().length>0;
  const same = (a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const require = (ok,message)=>{if(!ok) throw new Error(message);};
  const seed = size => Array.from({length:size},(_,i)=>({id:'meter-'+(i+1),reading:String(10+i)}));
  const views = key => root.querySelector('[aria-label="'+key+'"]');
  const visibleError = (el=rows()[0]) => [...el?.querySelectorAll('li, p, span, div')??[]]
    .some(el=>el.childElementCount===0 && el.textContent.trim()==='Enter a reading' && el.checkVisibility({visibilityProperty:true}));
  const liveRows = expected => {
    const actual = rows();
    if(actual.length!==expected.length) return false;
    return actual.every((el,i)=>{
      const wanted=expected[i], input=el.querySelector('input');
      return el.dataset.rowId===wanted.id && !!input && !input.matches(':disabled,[hidden],[type=hidden]') && input.value===wanted.reading;
    }) && usable(actual[0]?.querySelector('input'));
  };
  const topology = expected => same(run.topology(),{type:'group',children:expected.map(r=>({type:'input',name:r.id,children:[]}))});
  const payload = () => ({asset:'EQ-113',result:'normal',note:'',rows:structuredClone(expected)});
  let run, expected, original, marks={}, pending, observer, unsubscribe, lastFocus;
  const conditions = {
    open:()=>usable(field('Asset code')) && field('Asset code').value==='EQ-113',
    measurements:()=>liveRows(expected),
    edit:()=>run.app.get().rows[0]?.reading===expected[0].reading,
    required:()=>visibleError(),
    cleared:()=>!visibleError() && conditions.edit(),
    add:()=>document.activeElement===row(expected.at(-1).id) && liveRows(expected),
    remove:()=>document.activeElement===row(expected[0].id) && liveRows(expected),
    save:()=>same(run.app.draft('inspection'),{...payload(),serial:original+1}),
    submit:()=>same(run.app.submitted('inspection'),payload()),
  };
  const check = () => {
    if(!pending || pending.start===undefined)return;
    // Timestamp the successful observation, not the cost of the oracle scan.
    const match=performance.now();
    if(!conditions[pending.key]())return;
    const {key,start}=pending;
    marks[key]={start,match,elapsed:match-start};
    pending=null;
  };
  // Actor notifications witness commits. DOM mutations/focus witness rendered states.
  // One microtask after an input covers synchronous no-mutation updates/default actions.
  function start(event) {
    if(!pending || pending.start!==undefined || event.type!==pending.event)return;
    pending.start=performance.now();
    queueMicrotask(check);
  }
  function startClick(event) {
    if(event.target.closest('button')?.textContent.trim()===pending?.button)start(event);
  }
  document.addEventListener('click',startClick,true);
  document.addEventListener('input',start,true);
  document.addEventListener('focusin',()=>{lastFocus=performance.now();queueMicrotask(check);});
  observer = new MutationObserver(check);
  observer.observe(root,{subtree:true,childList:true,attributes:true,characterData:true});
  window.witness={
    async open(size) {
      original=size;
      expected=seed(size);
      pending={key:'open',start:performance.now()};
      run=EquipmentStudy.open(root,{initialDrafts:{inspection:{...payload(),serial:size}},transport:async()=>{}});
      unsubscribe=run.app.subscribe(check);
      check();
    },
    arm(key,event,button) {pending={key,event,button};},
    set(value) {expected[0].reading=value;},
    setLast(value) {expected.at(-1).reading=value;},
    settled() {return same(run.app.get().rows,expected);},
    async settleBeforeRemove() {
      await run.settled();
      const added = rows().at(-1);
      require(visibleError(added),'new blank row must show its required feedback before Remove');
      this.verify('settled');
    },
    add() {expected.push({id:'meter-'+(original+1),reading:''});},
    remove() {expected.shift();},
    rowIDs() {return expected.map(row=>row.id);},
    report() {return structuredClone(marks);},
    done(key) {return !!marks[key];},
    verify(key) {
      if(key==='measurements' || key==='add' || key==='remove' || key==='restored') {
        require(liveRows(expected),'row order, enabled state, identity keys, or field values differ');
        require(topology(expected),'FormKit topology differs');
      }
      if(key==='edit' || key==='cleared' || key==='settled' || key==='restored') {
        require(same(run.app.get().rows,expected),'actor rows are not settled');
        require(!visibleError(),'stale visible required message');
      }
      if(key==='measurements')window.__survivor=row(expected[1].id);
      if(key==='add')require(document.activeElement===row(expected.at(-1).id),'add lost focus');
      if(key==='remove'){
        require(document.activeElement===row(expected[0].id),'remove lost focus');
        require(row(expected[0].id)===window.__survivor,'survivor replaced during row operations');
      }
      if(key==='review') require(views('Review record'),'review not rendered');
      if(key==='submit')require(conditions.submit(),'submission payload differs');
    },
    negativeControls() {
      const throws = (fn,message) => {
        let rejected=false;
        try {fn();} catch(err){rejected=err.message.includes(message);}
        require(rejected,'negative control failed: '+message);
      };
      [expected[0],expected[1]]=[expected[1],expected[0]];
      try {throws(()=>this.verify('measurements'),'row order');}
      finally{[expected[0],expected[1]]=[expected[1],expected[0]];}
      const marker = document.createElement('p');
      marker.textContent='Enter a reading';
      rows()[0].append(marker);
      try{throws(()=>this.verify('settled'),'stale visible');}finally{marker.remove();}
      const parked = document.activeElement;
      root.querySelector('[aria-label="Steps"] button').focus();
      try{throws(()=>this.verify('add'),'add lost focus');}finally{parked.focus();}
      return ['wrong retained order','stale visible feedback','lost focus'];
    },
    diagnostic() {
      return {marks, pending, lastFocus, state:run?.app.get(), topology:run?.topology(),
        active:document.activeElement?.outerHTML.slice(0,200), body:root.textContent.slice(-500)};
    },
    async close() {
      unsubscribe();
      observer.disconnect();
      run.close();
      require(!root.childElementCount,'DOM survived teardown');
      // FormKit React destroys nodes in a queued microtask; compare all adapters
      // after the same observable cleanup boundary, not inside unmount.
      await Promise.resolve();
      require(run.topology()===null,'FormKit registry entry survived teardown');
      require(run.app.listeners()===0,'app subscriber survived teardown');
    },
  };
}
