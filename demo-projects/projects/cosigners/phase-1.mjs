// Off-chain approval planner: does not sign wallets or enforce on-chain authority.
export function proposal({id,signers,threshold}){
  const allowed=[...new Set(signers.map(x=>x.toLowerCase()))];
  if(!id||allowed.some(x=>!/^0x[0-9a-f]{40}$/.test(x))||!Number.isInteger(threshold)||threshold<1||threshold>allowed.length) throw Error('INVALID_TERMS');
  return {id,chainId:10143,allowed,threshold,approvals:[],executed:false};
}
