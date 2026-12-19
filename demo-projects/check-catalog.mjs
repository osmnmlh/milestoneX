import {readFile,access} from 'node:fs/promises';
import assert from 'node:assert/strict';
const data=JSON.parse(await readFile(new URL('./catalog.json',import.meta.url)));
assert.equal(data.projects.length,5);
assert.equal(new Set(data.projects.map(p=>p.id)).size,5);
for(const p of data.projects){
  assert.equal(p.chainId,10143);assert.equal(p.isDemoConcept,true);assert.equal(p.milestones.length,3);
  assert.equal(p.fundingTargetWei,'100000000000000000');
  assert.equal(p.milestones.reduce((a,m)=>a+BigInt(m.targetWei),0n),BigInt(p.fundingTargetWei));
  for(const [i,m] of p.milestones.entries()){
    assert.equal(m.index,i);assert.equal(BigInt(m.minimumWei)*100n,BigInt(m.targetWei)*60n);
    assert.ok(m.criteria.length>=2&&m.criteria.length<=8&&m.criteria.every(c=>c.length<=300));
    assert.match(m.evidenceUrl,/^https:\/\/github\.com\/osmnmlh\/milestonex-demo-project\/commit\/[a-f0-9]{40}$/);assert.equal(m.status,'PUBLIC_EVIDENCE_NOT_DEPLOYED');
    for(const file of m.evidenceFiles)await access(new URL(file,import.meta.url));
  }
}
console.log('Catalog PASS: 5 demo concepts, 15 milestones, exact test MON accounting.');
