import {test} from 'node:test';import assert from 'node:assert/strict';import {deal} from './phase-1.mjs';
test('minimum is positive bigint',()=>{assert.equal(deal('100').minimum,100n);assert.throws(()=>deal('0'));});
