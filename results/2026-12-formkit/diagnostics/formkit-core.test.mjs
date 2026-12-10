import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sample } from './formkit-core.mjs';

test('creates, edits, mutates and fully destroys a tree at each size', async () => {
  for (const size of [3, 30, 300]) await sample(size);
});

test('does not report a sample if the committed value is wrong', async () => {
  await assert.rejects(sample(3, { newReading: 'not the expected reading' }), /commit:/);
  await sample(3);
});
