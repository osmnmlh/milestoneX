import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestAllocation } from './allocation.mjs';

const mon = n => (BigInt(n)*10n**18n).toString();
const phase = (milestone,minimum,funded,evidenceStatus='unknown')=>({milestone,minimumWei:mon(minimum),fundedWei:mon(funded),evidenceStatus});
test('100 MON target permits full 300 MON allocation',()=>{
  const result=suggestAllocation({amountWei:mon(300),preferredMilestone:0,phases:[phase(0,100,0)]});
  assert.equal(result.phases[0].suggestedWei,mon(300));
  assert.equal(result.surplusWei,mon(200));
  assert.equal(result.phases[0].exceedsMinimum,true);
});
test('gaps are filled, excess is assigned to the preferred phase without dilution',()=>{
  const r=suggestAllocation({amountWei:mon(300),preferredMilestone:1,phases:[phase(0,100,90,'positive'),phase(1,100,0),phase(2,100,100,'negative')]});
  assert.deepEqual(r.phases.map(x=>x.suggestedWei),[mon(10),mon(290),mon(0)]);
  assert.equal(r.phases.reduce((s,x)=>s+BigInt(x.suggestedWei),0n),BigInt(mon(300)));
  assert.equal(r.phases[2].evidenceStatus,'negative');
  assert.equal(r.advisoryOnly,true);
});
test('accept very large exact wei amounts without a policy cap',()=>{
  const amount=((1n<<256n)-1n).toString();
  const r=suggestAllocation({amountWei:amount,preferredMilestone:0,phases:[phase(0,100,100)]});
  assert.equal(r.phases[0].suggestedWei,amount);
});
test('reject malformed amount, duplicate phase, and missing chosen phase',()=>{
  for(const amountWei of ['0','-1','1.2','001','abc',((1n<<256n)).toString()])
    assert.throws(()=>suggestAllocation({amountWei,preferredMilestone:0,phases:[phase(0,100,0)]}),{code:'INVALID_ALLOCATION_INPUT'});
  assert.throws(()=>suggestAllocation({amountWei:'1',preferredMilestone:1,phases:[phase(0,100,0)]}),{code:'INVALID_ALLOCATION_INPUT'});
  assert.throws(()=>suggestAllocation({amountWei:'1',preferredMilestone:0,phases:[phase(0,100,0),phase(0,100,0)]}),{code:'INVALID_ALLOCATION_INPUT'});
});
