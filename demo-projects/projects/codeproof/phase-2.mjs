// Phase 2: verify receipt presence and successful execution on Monad testnet (read-only).
export async function verifyReceipt(rpc,txHash){
  if(!/^0x[0-9a-f]{64}$/i.test(txHash)) throw Error('INVALID_TX');
  if(BigInt(await rpc('eth_chainId',[]))!==10143n) throw Error('WRONG_CHAIN');
  const r=await rpc('eth_getTransactionReceipt',[txHash]);
  return !!r&&r.status==='0x1'&&r.transactionHash.toLowerCase()===txHash.toLowerCase()&&!!r.blockNumber;
}
