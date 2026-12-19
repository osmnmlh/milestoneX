// Operator-only publication. Read-only Monad RPC; no wallet key or transaction.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateInput, hashBytes } from './review.mjs';
import { createAIClient } from './frontend-client.mjs';

const addressPattern = /^0x[0-9a-fA-F]{40}$/;
const zero = '0x'+'0'.repeat(64);
const failure = code => { throw new Error(code); };
const word = n => BigInt(n).toString(16).padStart(64,'0');
function abiBytes(value) {
  if (typeof value !== 'string' || !/^0x(?:[0-9a-fA-F]{2})+$/.test(value) || value.length > 1_000_000)
    failure('INVALID_RPC_ABI');
  return Buffer.from(value.slice(2),'hex');
}
function at(buf,offset) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset+32 > buf.length) failure('INVALID_RPC_ABI');
  return buf.subarray(offset,offset+32);
}
const uint = (buf,offset) => BigInt('0x'+at(buf,offset).toString('hex'));
function offset(buf,position) {
  const n=uint(buf,position);
  if (n>BigInt(buf.length) || n%32n!==0n) failure('INVALID_RPC_ABI');
  return Number(n);
}
// v1 ProjectFactory.getProjects() -> address[]
function decodeProjects(result) {
  const buf=abiBytes(result), start=offset(buf,0), count=uint(buf,start);
  if (count>BigInt(Math.floor((buf.length-start-32)/32))) failure('INVALID_RPC_ABI');
  return Array.from({length:Number(count)},(_,i)=>{
    const w=at(buf,start+32+i*32);
    if (w.subarray(0,12).some(x=>x!==0)) failure('INVALID_RPC_ABI');
    return '0x'+w.subarray(12).toString('hex');
  });
}
// v1 getMilestone(uint256) -> (uint256,uint256,uint256,uint64,uint64,bytes32,bytes32,string)
export function decodeMilestone(result) {
  const buf=abiBytes(result), start=offset(buf,0);
  const end=uint(buf,start+4*32);
  const evidenceHash='0x'+at(buf,start+5*32).toString('hex');
  const reportHash='0x'+at(buf,start+6*32).toString('hex');
  const rel=offset(buf,start+7*32);
  if (rel<8*32) failure('INVALID_RPC_ABI');
  const textStart=start+rel, length=uint(buf,textStart);
  if (length>500n || length>BigInt(buf.length-textStart-32)) failure('INVALID_RPC_ABI');
  return {reviewEnd:end,evidenceHash,reportHash,evidenceUrl:new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(textStart+32,textStart+32+Number(length)))};
}
export function makeRpc(url,fetchFn=fetch) {
  return async (method,params) => {
    const r=await fetchFn(url,{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',
      body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(12000)});
    if (!r.ok) failure('RPC_UNAVAILABLE');
    const data=await r.json();
    if (data.error || data.result===undefined || data.result===null) failure('RPC_READ_FAILED');
    return data.result;
  };
}
export async function readChainContext({rpc,factory,project,milestone,criteria}) {
  if (!addressPattern.test(factory??'') || !addressPattern.test(project??'') || !Number.isSafeInteger(milestone) || milestone<0)
    failure('INVALID_PROJECT_OR_FACTORY');
  if (BigInt(await rpc('eth_chainId',[]))!==10143n) failure('WRONG_CHAIN');
  const block=await rpc('eth_getBlockByNumber',['latest',false]);
  if (!/^0x[0-9a-f]+$/i.test(block.number??'') || !/^0x[0-9a-f]+$/i.test(block.timestamp??'')) failure('INVALID_BLOCK');
  const call=(to,data)=>rpc('eth_call',[{to,data},block.number]);
  // Selectors derived from v1 ABI using Ethereum Keccak-256:
  // getProjects(), state(), currentMilestone(), getMilestone(uint256).
  if (!decodeProjects(await call(factory,'0xdcc60128')).includes(project.toLowerCase())) failure('PROJECT_NOT_IN_FACTORY');
  const [state,current,raw]=await Promise.all([call(project,'0xc19d93fb'),call(project,'0xb0304813'),call(project,'0x2442e1cb'+word(milestone))]);
  if (uint(abiBytes(state),0)!==2n || uint(abiBytes(current),0)!==BigInt(milestone)) failure('MILESTONE_NOT_IN_REVIEW');
  const info=decodeMilestone(raw);
  if (info.reviewEnd<=BigInt(block.timestamp) || info.evidenceHash===zero) failure('REVIEW_CLOSED_OR_MISSING_EVIDENCE');
  const input=validateInput({project,milestone,criteria,evidenceUrl:info.evidenceUrl});
  return {input:{project:input.project,milestone,criteria:input.criteria,evidenceUrl:input.evidenceUrl},...info, evidenceUrl:input.evidenceUrl};
}
export async function publishAndRead({baseUrl,token,input,expectedAnchor=zero,fetchFn=fetch}) {
  if (!token) failure('MISSING_SERVICE_TOKEN');
  const base=baseUrl.replace(/\/+$/,'');
  // An existing on-chain digest is authoritative; never generate a replacement for it.
  const client=createAIClient(base,fetchFn);
  if (expectedAnchor!==zero) {
    const existing=await client.getReview(input);
    if (!existing || existing.hash!==expectedAnchor || hashBytes(existing.canonicalJson)!==expectedAnchor)
      failure('ANCHORED_REPORT_NOT_AVAILABLE');
  }
  const r=await fetchFn(base+'/reviews',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify(input),signal:AbortSignal.timeout(65000),redirect:'error'});
  const result=await r.json();
  if (!r.ok) failure(result?.error??'PUBLISH_FAILED');
  const read=await client.getReview(input);
  if (!read || read.hash!==result.hash || read.canonicalJson!==result.canonicalJson ||
    hashBytes(read.canonicalJson)!==read.hash || (expectedAnchor!==zero && expectedAnchor!==read.hash)) failure('REPORT_INTEGRITY_FAILED');
  const report=JSON.parse(read.canonicalJson);
  if (report.chainId!==10143 || report.project!==input.project.toLowerCase() ||
      report.milestone!==input.milestone || report.evidenceUrl!==input.evidenceUrl || report.advisoryOnly!==true)
    failure('REPORT_CONTEXT_MISMATCH');
  return read;
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [project,milestoneText,criteriaFile]=process.argv.slice(2);
    if (!criteriaFile || !/^(0|[1-9][0-9]*)$/.test(milestoneText??'')) failure('USAGE: node --env-file=.env publish-review.mjs ESCROW PHASE CRITERIA_JSON');
    const criteria=JSON.parse(await readFile(criteriaFile,'utf8'));
    const {MONAD_TESTNET_RPC='https://testnet-rpc.monad.xyz',MONAD_FACTORY_ADDRESS:factory,
      AI_REVIEW_URL='http://127.0.0.1:8787',REVIEW_SERVICE_TOKEN:token}=process.env;
    const ctx=await readChainContext({rpc:makeRpc(MONAD_TESTNET_RPC),factory,project,milestone:Number(milestoneText),criteria});
    const result=await publishAndRead({baseUrl:AI_REVIEW_URL,token,input:ctx.input,expectedAnchor:ctx.reportHash});
    console.log(JSON.stringify({status:'PUBLISHED_AND_READ',project:ctx.input.project,milestone:ctx.input.milestone,
      evidenceUrl:ctx.evidenceUrl,evidenceHash:ctx.evidenceHash,reportHash:result.hash,
      findings:result.report.findings.length,anchored:ctx.reportHash===result.hash},null,2));
    // If desired the configured reporter wallet may separately call publishReport(phase,evidenceHash,reportHash).
  } catch(e) { console.error('Publication failed:',e.message); process.exitCode=1; }
}
