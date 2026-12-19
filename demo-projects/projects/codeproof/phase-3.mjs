import {createHash} from 'node:crypto';
// Phase 3: deterministic evidence reference, never claim tests ran from a diff.
export function evidenceSummary({commit,receiptVerified,testRunVerified}){
  if(!/^[a-f0-9]{40}$/.test(commit)) throw Error('INVALID_COMMIT');
  const record={chainId:10143,commit,receiptVerified:receiptVerified===true,testRunVerified:testRunVerified===true};
  return {...record,hash:'0x'+createHash('sha256').update(JSON.stringify(record)).digest('hex'),status:record.receiptVerified&&record.testRunVerified?'verified':'incomplete'};
}
