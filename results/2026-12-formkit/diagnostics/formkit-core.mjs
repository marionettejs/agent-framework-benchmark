import assert from 'node:assert/strict';
import { createNode, getNode } from '@formkit/core';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const clock = () => performance.now();
let sequence = 0;

export async function sample(rows, { newReading = '42.5' } = {}) {
  let phase = 'create';
  const started = clock();
  const all = [];
  try {
    const prefix = `fk-core-${++sequence}`;
    const make = (type, name, value, parent) => {
      const id = `${prefix}-${all.length}`;
      const node = createNode({ name, value, parent, props: { id }, type });
      all.push({ id, node });
      return node;
    };
    const root = make('group', 'equipment', {});
    const asset = make('input', 'asset', 'EQ-101', root);
    const readings = make('group', 'readings', {}, root);
    const add = (key, initial) => {
      const group = make('group', key, {}, readings);
      return { key, group, input: make('input', 'reading', initial, group), value: initial };
    };
    const originals = Array.from({ length: rows }, (_, i) => add(`meter-${i + 1}`, String(10 + i)));
    await root.settled;
    const createMs = clock() - started;
    const assertTree = expected => {
      assert.equal(root.value.asset, 'EQ-101');
      assert.ok(root.at('asset') === asset, 'asset node identity');
      assert.ok(root.at('readings') === readings, 'readings group identity');
      assert.deepEqual(Object.keys(root.value.readings), expected.map(({ key }) => key));
      assert.equal(readings.children.length, expected.length);
      for (const [i, { key, group, input, value }] of expected.entries()) {
        assert.ok(readings.children[i] === group, `row identity: ${key}`);
        assert.ok(root.at(['readings', key, 'reading']) === input, `reading identity: ${key}`);
        assert.equal(root.value.readings[key].reading, value);
      }
    };
    assertTree(originals);
    for (const { id, node } of all) assert.ok(getNode(id) === node, `registered node identity: ${id}`);

    phase = 'commit';
    const edited = originals.at(-1);
    let commits = 0;
    edited.input.on('commit', () => ++commits);
    const commitStart = clock();
    await edited.input.input(newReading, false);
    await root.settled;
    const commitMs = clock() - commitStart;
    assert.equal(commits, 1);
    edited.value = '42.5';
    assertTree(originals);

    phase = 'add/remove';
    const victim = originals[Math.floor(rows / 2)];
    const mutationStart = clock();
    const appended = add(`meter-${rows + 1}`, '77');
    victim.input.destroy();
    victim.group.destroy();
    await root.settled;
    const addRemoveMs = clock() - mutationStart;
    assertTree([...originals.filter(row => row !== victim), appended]);
    for (const node of [victim.group, victim.input]) {
      assert.ok(getNode(all.find(entry => entry.node === node).id) == null);
      assert.equal(node.parent, null);
    }

    phase = 'destroy';
    const stillRegistered = all.filter(({ node }) => node !== victim.group && node !== victim.input);
    let destroys = 0;
    for (const { node } of stillRegistered) node.on('destroyed', event => {
      if (event.origin === node) ++destroys;
    });
    const teardownStart = clock();
    for (const { node } of [...stillRegistered].reverse()) node.destroy();
    const destroyMs = clock() - teardownStart;
    assert.equal(destroys, stillRegistered.length);
    assert.equal(root.children.length, 0);
    assert.equal(readings.children.length, 0);
    for (const { id, node } of all) {
      assert.ok(getNode(id) == null);
      node.emit('destroyed', node);
    }
    assert.equal(destroys, stillRegistered.length, 'destroy must clear registered listeners');
    return { createMs, commitMs, addRemoveMs, destroyMs };
  } catch (cause) {
    for (const { id, node } of all.reverse()) if (getNode(id) === node) node.destroy();
    throw new Error(`${phase}: ${cause.message}`, { cause });
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    sizes: { type: 'string', default: '3,30,300' },
    warmups: { type: 'string', default: '3' },
    repeats: { type: 'string', default: '10' }
  } });
  const integers = (value, min) => {
    assert.match(value, /^\d+$/);
    const n = Number(value);
    assert(Number.isSafeInteger(n) && n >= min);
    return n;
  };
  const sizes = values.sizes.split(',').map(size => integers(size, 1));
  const warmups = integers(values.warmups, 0);
  const repeats = integers(values.repeats, 1);
  const output = { runtime: process.version, context: 'headless FormKit Core, no renderer',
    units: 'ms', sizes, warmups, repeats, samples: [], failures: [] };
  for (const rows of sizes) {
    for (let iteration = -warmups; iteration < repeats; iteration++) {
      try {
        const timings = await sample(rows);
        if (iteration >= 0) output.samples.push({ rows, iteration, ...timings });
      } catch (error) {
        output.failures.push({ rows, iteration, warmup: iteration < 0, error: error.message });
      }
    }
  }
  console.log(JSON.stringify(output, null, 2));
  if (output.failures.length) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
