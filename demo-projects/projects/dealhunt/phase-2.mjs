export function pledge(d,buyer,amountWei){
  const n=BigInt(amountWei);
  if(d.closed||!/^0x[0-9a-f]{40}$/i.test(buyer)||n<=0n)throw Error('INVALID_PLEDGE');
  const a=buyer.toLowerCase();
  return {...d,contributions:{...d.contributions,[a]:(d.contributions[a]??0n)+n}};
}
export function total(d){return Object.values(d.contributions).reduce((a,b)=>a+b,0n);}
