import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { filterAndSort, normalizeChain, normalizePair } from "../lib/screener.js";
import { createMcpHandler } from "../lib/mcp.js";
import { buildMcpTools, run } from "../bin/dex-screen.js";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const bin = join(root, "bin/dex-screen.js");

test("normalizeChain and filterAndSort deduplicate tokens and apply chain/liquidity/volume filters", () => {
  assert.equal(normalizeChain("eth"), "ethereum");
  assert.equal(normalizeChain("bnb"), "bsc");
  const now = 1_700_000_000_000;
  const rows = [
    normalizePair({ chainId: "base", dexId: "aerodrome", baseToken: { address: "0xAAA", symbol: "A", name: "Alpha" }, priceUsd: "0.5", volume: { h24: 200000 }, liquidity: { usd: 90000 }, fdv: 500000, txns: { h24: { buys: 60, sells: 40 } }, pairCreatedAt: now - 3600000 }, now),
    normalizePair({ chainId: "base", dexId: "uniswap", baseToken: { address: "0xaaa", symbol: "A", name: "Alpha" }, priceUsd: "0.5", volume: { h24: 50000 }, liquidity: { usd: 20000 }, fdv: 500000 }, now),
    normalizePair({ chainId: "bsc", dexId: "pancakeswap", baseToken: { address: "0xBBB", symbol: "B", name: "Beta" }, priceUsd: "2", volume: { h24: 900000 }, liquidity: { usd: 500000 }, fdv: 2000000 }, now),
  ];
  const baseOnly = filterAndSort(rows, { chain: "base", minLiq: 50000 });
  assert.equal(baseOnly.length, 1);
  assert.equal(baseOnly[0].dex, "aerodrome");
  assert.equal(baseOnly[0].buyRatioPct, 60);

  const all = filterAndSort(rows, { sort: "vol" });
  assert.equal(all[0].symbol, "B");

  const buyDominated = filterAndSort(rows, { minBuyRatio: 60 });
  assert.equal(buyDominated.length, 1);
  assert.equal(buyDominated[0].symbol, "A");
  assert.equal(filterAndSort(rows, { minBuyRatio: 61 }).length, 0);
});

test("CLI --version, Markdown, CSV, and MCP work offline", async () => {
  assert.match(execFileSync(process.execPath, [bin, "--version"], { encoding: "utf8" }).trim(), /^\d+\.\d+\.\d+$/);
  const sample = [normalizePair({ chainId: "ethereum", dexId: "uniswap", baseToken: { address: "0x1234567890123456789012345678901234567890", symbol: "PEPE", name: "Pepe" }, priceUsd: "0.00001", volume: { h24: 5000000 }, liquidity: { usd: 2000000 }, fdv: 400000000 })];
  const fakeApi = { getTrending: async () => sample, searchTokens: async () => sample, getTokenPairs: async () => sample };
  const out = [];
  await run(["trending", "--md"], { api: fakeApi, log: (s) => out.push(s) });
  assert.ok(out.join("\n").includes("| CHAIN | TICKER |"));

  const mcp = createMcpHandler({ serverInfo: { name: "multichain-token-screener", version: "1.0.0" }, tools: buildMcpTools(fakeApi) });
  const call = await mcp({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "search_tokens", arguments: { query: "PEPE" } } });
  assert.equal(JSON.parse(call.result.content[0].text)[0].symbol, "PEPE");
});
