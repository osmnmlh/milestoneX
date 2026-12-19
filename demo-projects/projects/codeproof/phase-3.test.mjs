import {test} from 'node:test';import assert from 'node:assert/strict';import {evidenceSummary} from './phase-3.mjs';
test('unverified tests are incomplete',()=>{const x=evidenceSummary({commit:'a'.repeat(40),receiptVerified:true,testRunVerified:false});assert.equal(x.status,'incomplete');assert.equal(x.hash.length,66);});
