import {test} from 'node:test';import assert from 'node:assert/strict';import {commitProof} from './phase-1.mjs';
test('immutable commit only',()=>{assert.equal(commitProof('https://github.com/team/demo/commit/'+'a'.repeat(40)).sha,'a'.repeat(40));assert.throws(()=>commitProof('https://github.com/team/demo/tree/main'));});
