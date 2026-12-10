import { getNode } from '@formkit/core';
import { makeApp } from './domain.js';
import { mount } from '__renderer__';
export function open(el, options) {
  const app=makeApp(options);
  const destroy=mount(el,app);
  function topology(){
    const shape=node=>({type:node.type,name:node.name,children:node.children.map(shape)});
    const root=getNode('equipment-root');
    return root?{type:root.type,children:root.children.map(shape)}:null;
  }
  function settled() {
    const root=getNode('equipment-root');
    if(!root)throw new Error('Expected a registered FormKit root before tracking settlement');
    return root.settled;
  }
  return { app, topology, settled, close(){destroy();app.stop();} };
}
