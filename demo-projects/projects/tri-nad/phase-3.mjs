// Gas limit and value estimates; not a real transaction or performance benchmark.
export function canFund({balanceWei,valueWei,estimatedGas,gasPriceWei}){
  const [b,v,g,p]=[balanceWei,valueWei,estimatedGas,gasPriceWei].map(BigInt);
  if([b,v,g,p].some(x=>x<0n))throw Error('INVALID_ESTIMATE');
  const gasLimit=(g*115n+99n)/100n;
  const required=v+gasLimit*p;
  return {gasLimit,required,affordable:b>=required};
}
