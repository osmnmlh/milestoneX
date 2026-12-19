import {ready} from './phase-2.mjs';
// Model one-time execution authorization; on-chain signer verification is future work.
export function markExecuted(p){
  if(!ready(p)) throw Error('THRESHOLD_NOT_MET');
  return {...p,executed:true};
}
