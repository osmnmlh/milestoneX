import {test} from 'node:test';import assert from 'node:assert/strict';import {batches} from './phase-2.mjs';
test('same sender serialized, independent candidates grouped',()=>{const t=[{sender:'a',target:'b'},{sender:'a',target:'c'},{sender:'d',target:'e'}];assert.deepEqual(batches(t),[[t[0],t[2]],[t[1]]]);});
