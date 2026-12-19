// Node 20+. Read-only checks after forge build. Never loads a signer.
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

function read(path) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function check(ok, label) {
  console.log(ok ? "PASS" : "BLOCKED", label);
  if (!ok) process.exitCode = 1;
}

async function rpc(method, params = []) {
  const response = await fetch("https://testnet-rpc.monad.xyz", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(method + " HTTP " + response.status);
  const { result, error } = await response.json();
  if (error || !/^0x[0-9a-f]+$/i.test(result)) throw new Error(method + " failed");
  return BigInt(result);
}

const args = process.argv.slice(2);
const [wallet] = args;
if (args.length > 1 || (args.length && !/^0x[0-9a-f]{40}$/i.test(wallet))) {
  throw new Error("Expected one optional public wallet address");
}

const script = read("./Deploy.s.sol");
check(/reviewWindow:\s*120\b/.test(script), "Demo config uses the agreed 120-second review");

check(!/MockUSD|IERC20/.test(script), "Deployment script uses native MON only (no token)");
check(!/permit/i.test(read("../src/MilestoneEscrow.sol")), "Escrow has no permit/token flow");

for (const name of ["ProjectFactory", "MilestoneEscrow"]) {
  const { abi } = JSON.parse(read(`../out/${name}.sol/${name}.json`));
  const moduleText = read(`../../apps/web/src/abi/v1/${name}.ts`);
  const web = JSON.parse(moduleText.slice(moduleText.indexOf("["), moduleText.lastIndexOf("]") + 1));
  check(isDeepStrictEqual(abi, web), name + " v1 web ABI matches local build");
  if (name === "MilestoneEscrow") {
    check(abi.some(item => item.type === "function" && item.name === "fund" && item.stateMutability === "payable"),
      "Escrow exposes payable fund(id)");
  }
}

const chain = await rpc("eth_chainId");
check(chain === 10143n, "Monad testnet chain ID " + chain);
if (chain === 10143n) {
  console.log("Gas price quote (wei per gas)", String(await rpc("eth_gasPrice")));
  if (wallet) {
    const balance = await rpc("eth_getBalance", [wallet, "latest"]);
    check(balance > 0n, "Wallet balance (wei) " + balance);
  }
}
