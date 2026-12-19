import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeMilestone,readChainContext,publishAndRead} from './publish-review.mjs';
const project='0x'+'1'.repeat(40), factory='0x'+'2'.repeat(40), evidenceUrl='https://github.com/example/demo/commit/'+'a'.repeat(40);
const evidenceHash='0x'+'c'.repeat(64), zero='0x'+'0'.repeat(64);
const w=n=>BigInt(n).toString(16).padStart(64,'0');
const h=(s)=>s.slice(2);
const str=Buffer.from(evidenceUrl).toString('hex');
const raw='0x'+w(32)+w(100)+w(60)+w(0)+w(1200)+w(1300)+h(evidenceHash)+h(zero)+w(256)+w(str.length/2)+str.padEnd(Math.ceil(str.length/64)*64,'0');
const context={factory,project,milestone:0,criteria:['Cüzdan bağlantısı']};
function fakeRpc({chain='0x279f',state=2,current=0,blockTime=1250,member=project,milestoneRaw=raw}={}) {
  return async (method,params)=>{
    if(method==='eth_chainId') return chain;
    if(method==='eth_getBlockByNumber') return {number:'0x10',timestamp:'0x'+blockTime.toString(16)};
    assert.equal(method,'eth_call');assert.equal(params[1],'0x10');
    const {to,data}=params[0];
    if(data==='0xdcc60128') {assert.equal(to,factory);return '0x'+w(32)+w(1)+h(member).padStart(64,'0');}
    assert.equal(to,project);
    if(data==='0xc19d93fb')return '0x'+w(state);
    if(data==='0xb0304813')return '0x'+w(current);
    if(data==='0x2442e1cb'+w(0))return milestoneRaw;
    throw Error('Unexpected call');
  };
}
test('v1 ABI decode and verified chain context uses exact proof, not founder request',async()=>{
  assert.deepEqual(decodeMilestone(raw),{reviewEnd:1300n,evidenceHash,reportHash:zero,evidenceUrl});
  const c=await readChainContext({...context,rpc:fakeRpc()});
  assert.deepEqual(c.input,{project,milestone:0,criteria:context.criteria,evidenceUrl});
  assert.equal(c.evidenceHash,evidenceHash);
});
test('chain proof gate rejects incorrect chain, factory, phase, expiry and invalid ABI',async()=>{
  for(const [options,error] of [
    [{chain:'0x1'},'WRONG_CHAIN'],
    [{member:factory},'PROJECT_NOT_IN_FACTORY'],
    [{state:1},'MILESTONE_NOT_IN_REVIEW'],
    [{current:1},'MILESTONE_NOT_IN_REVIEW'],
    [{blockTime:1300},'REVIEW_CLOSED_OR_MISSING_EVIDENCE'],
    [{milestoneRaw:'0x00'},'INVALID_RPC_ABI']
  ]) await assert.rejects(readChainContext({...context,rpc:fakeRpc(options)}),{message:error});
});
test('existing on-chain digest cannot be replaced by new publication',async()=>{
  await assert.rejects(publishAndRead({baseUrl:'http://localhost:8787',token:'test',input:{...context,evidenceUrl},
    expectedAnchor:evidenceHash,fetchFn:async (url,opts)=>{
      assert.equal(opts.method,'GET');return new Response(JSON.stringify({error:'REPORT_NOT_FOUND'}),{status:404});
    }}),{message:'ANCHORED_REPORT_NOT_AVAILABLE'});
});
