import {createHash} from 'node:crypto';
// SHA-256 credential fingerprint; no names/email/student IDs put on-chain.
export function credentialDigest({moduleId,completionProof,recipient}){
  if(!moduleId||!completionProof||!/^0x[0-9a-f]{40}$/i.test(recipient)) throw Error('INVALID_CREDENTIAL');
  return '0x'+createHash('sha256').update(JSON.stringify([10143,moduleId,completionProof,recipient.toLowerCase()])).digest('hex');
}
