import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateInput, fetchEvidence, askModel, generateReport, hashBytes } from './review.mjs';
import { createReviewServer } from './server.mjs';

const sha = 'a'.repeat(40);
const url = 'https://github.com/example/demo/commit/' + sha;
const input = {project:'0x'+'1'.repeat(40),milestone:0,criteria:['Cüzdan bağlantısı','Testler'],evidenceUrl:url};
const evidence = {sha,url,files:[{path:'wallet.ts',status:'modified',patch:'+connect()'}],limitation:'Only diff'};
const findings = {findings:[{criterionIndex:0,status:'positive',explanation:'Bağlantı kodu eklenmiş.',fileIndices:[0]},{criterionIndex:1,status:'unknown',explanation:'Test sonucu yok.',fileIndices:[]}]};
const generate = (raw, output = findings) => generateReport(raw,{evidenceProvider:async()=>evidence,modelProvider:async()=>output,modelName:'test-model',now:()=>new Date('2026-12-19T10:00:00Z')});

test('reject mutable refs, injection in URL, arbitrary destinations and invalid input',()=>{
  for(const evidenceUrl of ['https://github.com/example/demo/tree/main','https://github.com.evil.test/example/demo/commit/'+sha,'https://127.0.0.1/test',url+'?x=1','https://github.com/example/../commit/'+sha])
    assert.throws(()=>validateInput({...input,evidenceUrl}),{code:'INVALID_INPUT'});
  assert.throws(()=>validateInput({...input,milestone:-1}),{code:'INVALID_INPUT'});
});
test('fetch only fixed GitHub API and bound evidence',async()=>{
  const result=await fetchEvidence(validateInput(input),async (target,options)=>{
    assert.equal(target,'https://api.github.com/repos/example/demo/commits/'+sha);
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.Authorization,undefined);
    return new Response(JSON.stringify({sha,files:[{filename:'wallet.ts',patch:'x'.repeat(5000)}]}));
  });
  assert.equal(result.files[0].patch.length,3000);
  assert.equal(result.limited,true);
});
test('unreadable evidence fails instead of faking a report',async()=>{
  await assert.rejects(fetchEvidence(validateInput(input),async()=>new Response(JSON.stringify({sha,files:[]}))),{code:'EVIDENCE_UNAVAILABLE'});
  await assert.rejects(askModel({},{}),{code:'AI_UNAVAILABLE'});
});
test('model output with invented reference or duplicate criterion is rejected',async()=>{
  await assert.rejects(generate(input,{findings:[{...findings.findings[0],fileIndices:[99]},findings.findings[1]]}),{code:'AI_REPORT_INVALID'});
  await assert.rejects(generate(input,{findings:[findings.findings[0],findings.findings[0]]}),{code:'AI_REPORT_INVALID'});
});
test('report commitment binds exact text, milestone and evidence',async()=>{
  const a=await generate(input);
  assert.equal(a.hash,hashBytes(a.bytes));
  assert.equal(a.report.advisoryOnly,true);
  assert.equal(a.report.findings[0].sources[0].url,url);
  assert.equal(a.report.findings[1].status,'unknown');
  assert.notEqual(a.hash,(await generate({...input,milestone:1})).hash);
});
test('HTTP authentication, immutable report retrieval and tamper detection',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'mx-review-'));
  const server=createReviewServer({token:'test-secret',directory,generate,modelName:'test-model'});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));await rm(directory,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+server.address().port;
  const headers={Authorization:'Bearer test-secret','Content-Type':'application/json'};
  assert.equal((await fetch(base+'/reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})).status,401);
  const allocation=await fetch(base+'/allocations',{method:'POST',headers,body:JSON.stringify({amountWei:'300',preferredMilestone:0,phases:[{milestone:0,minimumWei:'100',fundedWei:'0',evidenceStatus:'unknown'}]})});
  assert.equal(allocation.status,200);
  assert.equal((await allocation.json()).phases[0].suggestedWei,'300');
  const exit=await fetch(base+'/exit-quote',{method:'POST',headers,body:JSON.stringify({phaseIndex:1,phaseCount:3,reason:'voluntary',uncommittedWei:'10000'})});
  assert.equal(exit.status,200);
  assert.equal((await exit.json()).penaltyWei,'300');
  const response=await fetch(base+'/reviews',{method:'POST',headers,body:JSON.stringify(input)});
  assert.equal(response.status,201);
  const report=await response.json();
  assert.equal(report.hash,hashBytes(report.canonicalJson));
  const get=await fetch(base+'/reviews/'+report.hash,{headers});
  assert.equal(get.status,200);
  assert.equal((await get.json()).canonicalJson,report.canonicalJson);
  await writeFile(join(directory,report.hash+'.json'),'{}');
  assert.equal((await fetch(base+'/reviews/'+report.hash,{headers})).status,500);
});
