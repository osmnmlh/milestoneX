// Verify all 15 links are readable without GitHub credentials. Never turns a deployment status into a claim.
import {readFile,writeFile} from 'node:fs/promises';
const [manifest,output]=process.argv.slice(2);
if(!manifest||!output){console.error('Usage: node verify-public.mjs EXPORTED_CATALOG VERIFIED_CATALOG');process.exit(1);}
const data=JSON.parse(await readFile(manifest,'utf8'));
for(const p of data.projects)for(const m of p.milestones){
  const u=/^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9_.-]+)\/commit\/([a-f0-9]{40})$/.exec(m.evidenceUrl??'');
  if(!u)throw Error('INVALID_COMMIT_URL');
  const [,owner,repo,sha]=u;
  const r=await fetch('https://api.github.com/repos/'+owner+'/'+repo+'/commits/'+sha,{headers:{'User-Agent':'MilestoneX-demo-verifier',Accept:'application/vnd.github+json'},redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('NOT_PUBLIC_OR_UNAVAILABLE: '+r.status+' '+p.id+' phase '+(m.index+1));
  const info=await r.json();
  if(info.sha!==sha||!Array.isArray(info.files)||!m.evidenceFiles.every(f=>info.files.some(x=>x.filename===f&&typeof x.patch==='string')))throw Error('EVIDENCE_MISMATCH');
  m.status='PUBLIC_EVIDENCE_VERIFIED_NOT_DEPLOYED';console.log('Verified',p.id,m.index+1);
}
await writeFile(output,JSON.stringify(data,null,2)+'\n');
