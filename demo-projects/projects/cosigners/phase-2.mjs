export function approve(p,signer){
  const a=signer.toLowerCase();
  if(p.executed||!p.allowed.includes(a)||p.approvals.includes(a)) throw Error('NOT_ELIGIBLE');
  return {...p,approvals:[...p.approvals,a]};
}
export function ready(p){return p.approvals.length>=p.threshold&&!p.executed;}
