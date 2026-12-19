import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exitRateBps, quoteExit } from './exit-quote.mjs';
const mon = n => (BigInt(n)*10n**18n).toString();
const quote = (phaseIndex,reason='voluntary',uncommittedWei=mon(100)) =>
  quoteExit({phaseIndex,phaseCount:3,reason,uncommittedWei});
test('three milestone rates: 5, 3, 1 percent',()=>{
  assert.deepEqual([0,1,2].map(i=>exitRateBps(i,3)),[500,300,100]);
  assert.deepEqual([0,1,2].map(i=>quote(i).refundWei),[mon(95),mon(97),mon(99)]);
  assert.equal(exitRateBps(0,1),500);
});
test('protected exits never incur a penalty',()=>{
  for (const reason of ['rejected','review_timeout','delivery_failed','minimum_failed','founder_cancelled']) {
    const result=quote(0,reason);
    assert.equal(result.penaltyWei,'0'); assert.equal(result.refundWei,mon(100));
  }
});
test('fee applies only to uncommitted principal and exact integer wei is conserved',()=>{
  const result=quote(1,'voluntary',mon(40));
  assert.equal(result.penaltyWei, (12n*10n**17n).toString());
  assert.equal(BigInt(result.penaltyWei)+BigInt(result.refundWei),BigInt(mon(40)));
  assert.equal(quote(2,'voluntary','1').penaltyWei,'0');
  assert.equal(quote(0,'voluntary','0').refundWei,'0');
});
test('bad phase or reason is rejected',()=>{
  assert.throws(()=>quote(3),{code:'INVALID_EXIT_INPUT'});
  assert.throws(()=>quote(0,'arbitrary'),{code:'INVALID_EXIT_INPUT'});
  assert.throws(()=>quote(0,'voluntary','-1'),{code:'INVALID_EXIT_INPUT'});
});
