// Separate sender and target lanes; scheduling candidates, not TPS predictions.
export function buildLanes(tasks){
  const seen=new Set();
  return tasks.map(t=>{
    if(!t.id||seen.has(t.id)||!/^0x[0-9a-f]{40}$/i.test(t.sender)||!/^0x[0-9a-f]{40}$/i.test(t.target))throw Error('INVALID_TASK');
    seen.add(t.id);return {...t,sender:t.sender.toLowerCase(),target:t.target.toLowerCase(),chainId:10143};
  });
}
