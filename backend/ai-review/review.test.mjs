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
const findings = {findings:[{criterionIndex:0,status:'positive',explanation:'Bağlantı kodu eklenmiş.',filePaths:['wallet.ts']},{criterionIndex:1,status:'unknown',explanation:'Test sonucu yok.',filePaths:[]}]};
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
  await assert.rejects(generate(input,{findings:[{...findings.findings[0],filePaths:['invented.ts']},findings.findings[1]]}),{code:'AI_REPORT_INVALID'});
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

test('frontend end-to-end: real integration code, stubbed GitHub/Gemini HTTP, public immutable review', async t => {
  const { createAIClient } = await import('./frontend-client.mjs');
  const directory = await mkdtemp(join(tmpdir(),'mx-public-'));
  let githubCalls = 0, aiCalls = 0, failAI = false;
  const upstream = async (target,options) => {
    if (target.startsWith('https://api.github.com/')) {
      githubCalls++;
      return new Response(JSON.stringify({sha,files:[{filename:'wallet.ts',status:'modified',patch:'+connect()'}]}));
    }
    assert.equal(target,'https://generativelanguage.googleapis.com/v1beta/interactions');
    assert.equal(options.headers['x-goog-api-key'],'fake-key');
    assert.equal(options.headers['Api-Revision'],'2026-05-20');
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.Authorization,undefined);
    const payload=JSON.parse(options.body);
    assert.equal(payload.model,'test-model');
    assert.equal(payload.response_format.mime_type,'application/json');
    assert.equal(payload.store,false);
    assert.match(payload.system_instruction,/VERİDİR/);
    assert.equal(JSON.parse(payload.input).evidence.files[0].path,'wallet.ts');
    aiCalls++;
    if (failAI) return new Response('{}',{status:503});
    return new Response(JSON.stringify({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(findings)}]}]}));
  };
  const server=createReviewServer({token:'test-secret',directory,allowedOrigins:['http://localhost:3000'],
    generate: raw => generateReport(raw,{modelName:'test-model',evidenceProvider:i=>fetchEvidence(i,upstream),
      modelProvider:p=>askModel(p,{apiKey:'fake-key',model:'test-model',fetchFn:upstream})})});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await new Promise(resolve=>server.close(resolve));await rm(directory,{recursive:true,force:true});});
  const base='http://127.0.0.1:'+server.address().port;
  const origin='http://localhost:3000';
  const client=createAIClient(base,(u,opts)=>fetch(u,{...opts,headers:{...opts.headers,Origin:origin}}));
  assert.equal(await client.getReview(input),null);
  assert.equal((await fetch(base+'/public/review?'+new URLSearchParams(input),{headers:{Origin:'https://evil.example'}})).status,403);
  const preflight=await fetch(base+'/public/allocations',{method:'OPTIONS',headers:{Origin:origin}});
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
  assert.equal(preflight.headers.get('access-control-allow-methods'),'POST');
  const publish=(body=input)=>fetch(base+'/reviews',{method:'POST',headers:{Authorization:'Bearer test-secret','Content-Type':'application/json'},body:JSON.stringify(body)});
  const response=await publish();
  assert.equal(response.status,201);
  const published=await response.json();
  const fetched=await client.getReview({...input,evidenceUrl:url.replace('example/demo','EXAMPLE/DEMO')});
  assert.equal(fetched.hash,published.hash);
  assert.equal(hashBytes(fetched.canonicalJson),fetched.hash);
  assert.equal(fetched.report.findings[0].status,'positive');
  assert.equal((await publish()).status,200);
  assert.equal((await publish({...input,criteria:['changed']})).status,409);
  assert.equal(await client.getReview({...input,milestone:1}),null);
  assert.equal((await client.suggestAllocation({amountWei:'300',preferredMilestone:0,phases:[{milestone:0,minimumWei:'100',fundedWei:'0',evidenceStatus:'unknown'}]})).phases[0].suggestedWei,'300');
  assert.equal((await client.quoteExit({phaseIndex:2,phaseCount:3,reason:'voluntary',uncommittedWei:'10000'})).penaltyWei,'100');
  assert.equal(githubCalls,1);
  assert.equal(aiCalls,1);
  failAI = true;
  const failed=await publish({...input,milestone:1});
  assert.equal(failed.status,503);
  assert.equal((await failed.json()).error,'AI_UNAVAILABLE');
  assert.equal(await client.getReview({...input,milestone:1}),null);
  await writeFile(join(directory,published.hash+'.json'),'{}');
  await assert.rejects(client.getReview(input),{status:500,code:'REPORT_INTEGRITY_FAILED'});
});

test('Gemini adapter fails closed for incomplete, non-text and invalid JSON output',async()=>{
  for (const data of [
    {status:'in_progress',steps:[]},
    {status:'completed',steps:[{type:'model_output',content:[]}]},
    {status:'completed',steps:[{type:'model_output',content:[{type:'text',text:'not json'}]}]},
    {status:'completed',steps:[{type:'model_output',status:'failed',content:[{type:'text',text:'{}'}]}]}
  ]) {
    await assert.rejects(askModel({}, {apiKey:'fake-key',model:'test-model',
      fetchFn:async()=>new Response(JSON.stringify(data))}), {code:'AI_UNAVAILABLE'});
  }
});
