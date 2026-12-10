import { createApp } from 'vue';
import { defaultConfig, plugin } from '@formkit/vue';
import Equipment from './Equipment.vue';
export function mount(el,app) {
  const ui=createApp(Equipment,{app});
  ui.use(plugin,defaultConfig);
  ui.mount(el);
  return ()=>ui.unmount();
}
