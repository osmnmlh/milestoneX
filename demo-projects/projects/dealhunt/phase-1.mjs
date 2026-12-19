// Native-MON group-buy quote; bigint wei, no cap. Local model only.
export function deal(minimumWei){
  const minimum=BigInt(minimumWei);if(minimum<=0n)throw Error('BAD_MINIMUM');
  return {minimum,contributions:{},closed:false};
}
