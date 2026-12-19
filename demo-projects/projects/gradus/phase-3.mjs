export function revoke(registry,digest,issuer){
  const r=registry[digest];if(!r||r.issuer!==issuer||r.revoked)throw Error('INVALID_REVOKE');
  return {...registry,[digest]:{...r,revoked:true}};
}
export function verifyCredential(registry,digest){return !!registry[digest]&&!registry[digest].revoked;}
