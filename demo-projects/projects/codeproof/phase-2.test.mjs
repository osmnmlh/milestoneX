import {test} from 'node:test';import assert from 'node:assert/strict';import {verifyReceipt} from './phase-2.mjs';
test('receipt status and testnet chain',async()=>{const tx='0x'+'a'.repeat(64);assert.equal(await verifyReceipt(async(m)=>m==='eth_chainId'?'0x279f':{status:'0x1',transactionHash:tx,blockNumber:'0x1'},tx),true);await assert.rejects(verifyReceipt(async()=>1,tx));});
