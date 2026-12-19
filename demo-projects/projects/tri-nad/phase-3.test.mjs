import {test} from 'node:test';import assert from 'node:assert/strict';import {canFund} from './phase-3.mjs';
test('gas limit margin and exact wei',()=>{const v=canFund({balanceWei:'239',valueWei:'10',estimatedGas:'100',gasPriceWei:'2'});assert.equal(v.gasLimit,115n);assert.equal(v.affordable,false);assert.equal(v.required,240n);});
