import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
import { encodeFunctionData, decodeFunctionData, zeroAddress } from "viem";
import { factoryAbi, makeConfig } from "../scripts/prepare-demo-seed.mjs";

const catalog = JSON.parse(await readFile(new URL("../../../demo-projects/catalog.json", import.meta.url), "utf8"));

test("five labeled demo projects encode v1 createProject configs with exact wei and deadlines", () => {
  assert.equal(catalog.chainId, 10143);
  assert.equal(catalog.projects.length, 5);
  assert.equal(new Set(catalog.projects.map((p) => p.displayName)).size, 5);
  const founder = "0x0000000000000000000000000000000000000001";
  const timestamp = 100000n;
  for (const project of catalog.projects) {
    assert.equal(project.isDemoConcept, true);
    const config = makeConfig(project, founder, zeroAddress, timestamp);
    assert.equal(config.fundingDeadline, timestamp + 7200n);
    assert.equal(config.reviewWindow, 120n);
    assert.equal(config.phases.length, 3);
    assert.equal(config.phases.reduce((sum, p) => sum + p.target, 0n), BigInt(project.fundingTargetWei));
    config.phases.forEach((phase, i) => {
      assert.equal(phase.minimum * 100n, phase.target * 60n);
      assert.equal(phase.submitDeadline, timestamp + BigInt(3 + 2*i) * 3600n);
    });
    const encoded = encodeFunctionData({ abi: factoryAbi, functionName: "createProject", args: [config] });
    const decoded = decodeFunctionData({ abi: factoryAbi, data: encoded });
    assert.deepEqual(decoded.args[0], config);
  }
});
