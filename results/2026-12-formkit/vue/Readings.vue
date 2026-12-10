<script setup>
import { nextTick, useTemplateRef } from 'vue';

const { app, rows } = defineProps(['app', 'rows']);
const readingMessages = { required: 'Enter a reading' };
const rowElements = new Map();
const addButton = useTemplateRef('addButton');

function setRowElement(id, element) {
  if (element) rowElements.set(id, element);
  else rowElements.delete(id);
}

async function focusReading(id) {
  await nextTick();
  const input = rowElements.get(id)?.querySelector('input');
  (input ?? addButton.value)?.focus();
}

function addReading() {
  app.send('add');
  return focusReading(app.get().rows.at(-1)?.id);
}

function removeReading(id) {
  const index = rows.findIndex(row => row.id === id);
  const neighbor = rows[index + 1] ?? rows[index - 1];
  app.send('remove', undefined, id);
  return focusReading(neighbor?.id);
}
</script>
<template>
  <section aria-label="Readings">
    <div v-for="row in rows" :key="row.id" :ref="el => setRowElement(row.id, el)" :data-row-id="row.id">
      <FormKit type="text" :name="row.id" label="Reading" :model-value="row.reading"
        validation="required" validation-visibility="live" :validation-messages="readingMessages"
        @input="app.send('edit', String($event ?? ''), row.id)" />
      <button type="button" @click="removeReading(row.id)">Remove</button>
    </div>
    <button ref="addButton" type="button" @click="addReading">Add reading</button>
  </section>
</template>
