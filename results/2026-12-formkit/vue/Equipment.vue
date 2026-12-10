<script setup>
import { shallowRef, onUnmounted } from 'vue';
import { names, panels, history } from '../domain.js';
import Readings from './Readings.vue';
const { app } = defineProps(['app']);
const state=shallowRef(app.get());
const stop=app.subscribe(()=>{state.value=app.get();});
onUnmounted(stop);
let node;
async function settled(action) { await node?.settled; if(!app.get().busy) return action(); }
</script>
<template>
  <div>
    <nav aria-label="Forms">
      <button v-for="(name, kind) in names" :key="kind" type="button" :disabled="state.busy"
        @click="settled(() => app.open(kind))">{{name}}</button>
    </nav>
    <h1>{{names[state.kind]}}</h1>
    <FormKit :key="state.revision" id="equipment-root" type="form" :actions="false" @node="node=$event" @submit="app.submit">
      <fieldset :disabled="state.busy">
        <legend>Record</legend>
        <nav aria-label="Steps">
          <button v-for="(name, i) in panels" :key="name" type="button" :aria-current="state.panel===i?'step':undefined"
            @click="settled(() => app.send('panel',i))">{{name}}</button>
        </nav>
        <section v-if="state.panel===0" aria-label="Equipment details">
          <FormKit type="text" name="asset" label="Asset code" :model-value="state.asset" @input="app.send('asset',String($event ?? ''))" />
          <label>Condition <select :value="state.result" @change="app.send('result',$event.target.value)">
            <option value="normal">Normal</option><option value="repair">Needs repair</option>
          </select></label>
          <FormKit v-if="state.result==='repair'" type="text" name="note" label="Repair note" validation="required"
            :model-value="state.note" @input="app.send('note',String($event ?? ''))" />
        </section>
        <Readings v-else-if="state.panel===1" :app="app" :rows="state.rows" />
        <section v-else aria-label="Review record">
          <p>{{state.rows.length}} readings</p>
          <section v-if="state.kind==='followup'" aria-label="Repair history">
            <h2>Repair history</h2>
            <ul><li v-for="record in history" :key="record.id">{{record.summary}}: {{record.result}}</li></ul>
          </section>
          <button type="submit">Submit record</button>
        </section>
        <button type="button" @click="settled(app.save)">Save draft</button>
        <button type="button" @click="settled(() => app.open(state.kind))">Reopen draft</button>
      </fieldset>
    </FormKit>
    <p role="status">{{state.status}}</p>
  </div>
</template>
