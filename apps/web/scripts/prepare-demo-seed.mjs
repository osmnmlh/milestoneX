// Read-only: validates Monad testnet, skips existing demo names, simulates createProject.
// Does NOT access a private key, sign, send, transfer funds, or deploy a factory.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createPublicClient, http, parseAbi, encodeFunctionData, isAddress, zeroAddress } from "viem";

const catalog = JSON.parse(await readFile(new URL("../../../demo-projects/catalog.json", import.meta.url), "utf8"));
export const factoryAbi = parseAbi([
  "function getProjects() view returns (address[])",
  "function createProject((string name,address founder,address reporter,uint64 fundingDeadline,uint64 reviewWindow,(uint256 target,uint256 minimum,uint64 submitDeadline)[] phases) c) returns (address escrow)",
]);
const escrowAbi = parseAbi(["function name() view returns (string)", "function founder() view returns (address)"]);
export function makeConfig(project, founder, reporter, timestamp) {
  return {
    name: project.displayName,
    founder,
    reporter,
    fundingDeadline: timestamp + BigInt(project.fundingHours) * 3600n,
    reviewWindow: BigInt(project.reviewWindowSeconds),
    phases: project.milestones.map((m) => ({
      target: BigInt(m.targetWei),
      minimum: BigInt(m.minimumWei),
      submitDeadline: timestamp + BigInt(m.submitAfterHours) * 3600n,
    })),
  };
}

async function main() {
  const [factory, founder, reporter = zeroAddress] = process.argv.slice(2);
  if (![factory, founder, reporter].every((a) => a && isAddress(a)) ||
      [factory, founder].some((a) => a.toLowerCase() === zeroAddress) ||
      founder.toLowerCase() === reporter.toLowerCase()) {
    throw Error("Usage: node scripts/prepare-demo-seed.mjs FACTORY_ADDRESS FOUNDER_ADDRESS [REPORTER_ADDRESS]");
  }
  const rpc = process.env.MONAD_RPC_URL ?? "https://testnet-rpc.monad.xyz";
  const client = createPublicClient({ transport: http(rpc) });
  if (await client.getChainId() !== 10143) throw Error("Monad testnet (10143) only.");
  const code = await client.getCode({ address: factory });
  if (!code || code === "0x") throw Error("Factory has no deployed code.");
  const existing = await client.readContract({ address: factory, abi: factoryAbi, functionName: "getProjects" });
  const records = await Promise.all(existing.map(async (address) => ({
    address,
    name: await client.readContract({ address, abi: escrowAbi, functionName: "name" }),
    founder: await client.readContract({ address, abi: escrowAbi, functionName: "founder" }),
  })));
  const timestamp = (await client.getBlock()).timestamp;
  for (const project of catalog.projects) {
    const matches = records.filter((record) => record.name === project.displayName &&
      record.founder.toLowerCase() === founder.toLowerCase());
    if (matches.length) {
      console.log(project.id, "ALREADY_EXISTS", matches.map((m) => m.address).join(","));
      continue;
    }
    const config = makeConfig(project, founder, reporter, timestamp);
    await client.simulateContract({ account: founder, address: factory, abi: factoryAbi, functionName: "createProject", args: [config] });
    const data = encodeFunctionData({ abi: factoryAbi, functionName: "createProject", args: [config] });
    console.log(project.id, "SIMULATED_ONLY", "\n", "cast send", factory, data, "--rpc-url monad_testnet --account monad-deployer");
  }
  console.log("Read-only plan. Review each transaction; use the founder's keystore, rerun after any submission, and confirm testnet receipts.");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
