import {test} from 'node:test';import assert from 'node:assert/strict';import {proposal} from './phase-1.mjs';const a='0x'+'a'.repeat(40);
test('duplicate signers not counted',()=>{assert.throws(()=>proposal({id:'one',signers:[a,a],threshold:2}));assert.equal(proposal({id:'one',signers:[a],threshold:1}).chainId,10143);});
