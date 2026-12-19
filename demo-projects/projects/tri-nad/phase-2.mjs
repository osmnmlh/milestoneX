// Same wallets or same targets go to different candidate batches.
export function batches(tasks){
  const result=[];
  for(const task of tasks){
    let batch=result.find(b=>b.every(t=>t.sender!==task.sender&&t.target!==task.target&&t.sender!==task.target&&t.target!==task.sender));
    if(!batch){batch=[];result.push(batch);}batch.push(task);
  }
  return result;
}
