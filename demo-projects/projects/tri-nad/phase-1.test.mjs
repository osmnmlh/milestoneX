import {test} from 'node:test';import assert from 'node:assert/strict';import {buildLanes} from './phase-1.mjs';const a='0x'+'a'.repeat(40),b='0x'+'b'.repeat(40);
test('unique ids and testnet chain',()=>{const x={id:'one',sender:a,target:b};assert.equal(buildLanes([x])[0].chainId,10143);assert.throws(()=>buildLanes([x,x]));});
