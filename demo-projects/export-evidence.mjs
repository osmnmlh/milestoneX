// Creates a separate local Git repository with one real commit per milestone.
// No network, no private repo history, no secrets, no push or deployment.
import {mkdir,readFile,writeFile,copyFile,access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=dirname(fileURLToPath(import.meta.url));
const [destinationArg,remoteArg]=process.argv.slice(2);
if(!destinationArg||!/^https:\/\/github\.com\/[A-Za-z0-9-]{1,39}\/[A-Za-z0-9_.-]{1,100}\/?$/.test(remoteArg??'')){
  console.error('Usage: node export-evidence.mjs DESTINATION https://github.com/OWNER/PUBLIC-REPO');process.exit(1);
}
const destination=resolve(destinationArg),remote=remoteArg.replace(/\/$/,'');
try{await access(destination);throw Error('DESTINATION_MUST_NOT_EXIST');}catch(e){if(e.code!=='ENOENT')throw e;}
await mkdir(destination,{recursive:true});
const git=(...args)=>execFileSync('git',['-C',destination,...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
git('init','-b','main');git('config','user.name','MilestoneX Demo Concepts');git('config','user.email','demo@example.invalid');
await writeFile(resolve(destination,'README.md'),'# MilestoneX evidence demos\n\nFive independent hackathon demo prototypes. Testnet only. Team names are themes, not claims of affiliation. Each milestone is a separate code commit. No deployments or real investments are claimed.\n\nRun npm test.\n');
await writeFile(resolve(destination,'package.json'),JSON.stringify({name:'milestonex-public-demo-evidence',private:true,type:'module',scripts:{test:'node --test "projects/**/*.test.mjs"'},engines:{node:'>=20'}},null,2)+'\n');
git('add','README.md','package.json');git('commit','-m','Initialize isolated public demo evidence');
const catalog=JSON.parse(await readFile(resolve(root,'catalog.json'),'utf8'));
for(const p of catalog.projects){
  for(const m of p.milestones){
    for(const file of m.evidenceFiles){
      const out=resolve(destination,file);await mkdir(dirname(out),{recursive:true});await copyFile(resolve(root,file),out);
    }
    git('add','--',...m.evidenceFiles);git('commit','-m',p.id+': milestone '+(m.index+1)+' - '+m.name);
    m.evidenceUrl=remote+'/commit/'+git('rev-parse','HEAD');
    m.status='LOCAL_COMMIT_NOT_PUBLISHED';
  }
}
const criteriaDir=destination+'-criteria';
await mkdir(criteriaDir,{recursive:true});
for(const p of catalog.projects)for(const m of p.milestones)await writeFile(resolve(criteriaDir,p.id+'-phase-'+(m.index+1)+'.json'),JSON.stringify(m.criteria,null,2)+'\n');
const manifest=destination+'-catalog.json';
await writeFile(manifest,JSON.stringify(catalog,null,2)+'\n');
git('remote','add','origin',remote+'.git');
console.log('Created 15 milestone commits; NOT published. Manifest:',manifest);
console.log('After creating an EMPTY public GitHub repo, push from',destination,'with git push -u origin main.');
