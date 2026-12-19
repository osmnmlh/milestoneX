// Live HTTP GitHub + Gemini + backend + public frontend client, isolated rehearsal.
// No project is deployed or simulated as deployed; all stored rehearsal reports are deleted.
import { mkdtemp,rm } from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {createReviewServer} from './server.mjs';
import {generateReport,askModel} from './review.mjs';
import {publishAndRead} from './publish-review.mjs';
const {GEMINI_API_KEY:apiKey,GEMINI_MODEL:model='gemini-3.5-flash-lite'}=process.env;
const evidenceUrl='https://github.com/OpenZeppelin/openzeppelin-contracts/commit/ff3c63c8fbb2468c4c3e279ae1b77f18afc9d4bb';
const input={project:'0x'+'0'.repeat(40),milestone:0,evidenceUrl,
  criteria:['ERC165Checker içinde interfaceId bit temizliğine ilişkin kod değişikliği','MessageHashUtils domain separator için verifyingContract bit temizliği','Tüm testlerin başarıyla çalıştırıldığının kanıtı']};
const directory=await mkdtemp(join(tmpdir(),'mx-live-rehearsal-'));
const token=randomBytes(32).toString('hex');
const server=createReviewServer({token,directory,generate:raw=>generateReport(raw,{modelName:model,
  modelProvider:payload=>askModel(payload,{apiKey,model,fetchFn:async(...args)=>{
    const r=await fetch(...args); console.log('Gemini HTTP:',r.status); return r;
  }})})});
try {
  await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res);});
  const baseUrl='http://127.0.0.1:'+server.address().port;
  const result=await publishAndRead({baseUrl,token,input});
  console.log(JSON.stringify({status:'PASS_LIVE_E2E_REHEARSAL',model:result.model,evidenceUrl,
    reportHash:result.hash,findings:result.report.findings.map(({criterion,status,sources})=>({criterion,status,sources:sources.map(x=>x.path)})),
    note:'Real public GitHub diff + real Gemini + isolated API/client; no on-chain campaign or anchor.'},null,2));
} catch(e) { console.error('Live E2E rehearsal failed:',e.message);process.exitCode=1; }
finally { await new Promise(res=>server.close(res));await rm(directory,{recursive:true,force:true}); }
