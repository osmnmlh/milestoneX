export function register(registry,{digest,issuer,allowedIssuers}){
  if(!/^0x[0-9a-f]{64}$/i.test(digest)||!allowedIssuers.includes(issuer)||registry[digest])throw Error('INVALID_ISSUE');
  return {...registry,[digest]:{issuer,revoked:false}};
}
