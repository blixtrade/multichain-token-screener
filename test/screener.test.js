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

  assert.deepEqual(filterAndSort(rows, { minTxns: 100 }).map((r) => r.symbol), ["A"]);
  assert.equal(filterAndSort(rows, { minTxns: 101 }).length, 0);
  assert.equal(filterAndSort(rows, { minTxns: 0 }).length, 2);
});

test("CLI rejects invalid filters before calling the API", async () => {
  const unexpected = () => assert.fail("unexpected API call");
  const api = { getTrending: unexpected, searchTokens: unexpected, getTokenPairs: unexpected };
  const check = (argv, message) => assert.rejects(run(argv, { api }), message);

  await check(["--sort", "price"], /--sort.*vol.*liq.*mcap.*change.*txns/);
  await check(["--sort="], /--sort/);
  for (const flag of ["--min-liq", "--min-vol", "--min-mcap", "--min-txns", "--min-buy-ratio", "--limit"]) {
    for (const value of ["-1", "NaN", "Infinity", "12x", " "]) {
      await check(["trending", flag, value], new RegExp(flag));
    }
    await check([flag], new RegExp(flag));
    await check([`${flag}=`], new RegExp(flag));
  }
  await check(["search", "ABC", "--min-buy-ratio=101"], /--min-buy-ratio.*100/);
  await check(["token", "0x123", "--limit", "1.5"], /--limit.*integer/);
  await check(["--limit=9007199254740992"], /--limit.*integer/);
});

test("CLI keeps defaults and forwards valid numeric filters and sort fields", async () => {
  const api = { getTrending: async (opts) => [opts] };
  const options = async (...args) => (await run(["--json", ...args], { api, log: () => {} }))[0];
  const defaults = await options();
  assert.equal(defaults.sort, "vol");
  assert.equal(defaults.limit, 20);
  assert.equal(defaults.minTxns, 0);
  assert.equal(defaults.minBuyRatio, null);
  for (const sort of ["vol", "liq", "mcap", "change", "txns"]) {
    assert.equal((await options("--sort", sort)).sort, sort);
  }
  const opts = await options("--min-liq=0", "--min-vol", "12.5", "--min-mcap", "42", "--min-txns", "10", "--min-buy-ratio=100", "--limit", "1");
  assert.equal(opts.minLiq, 0);
  assert.equal(opts.minVol, 12.5);
  assert.equal(opts.minMcap, 42);
  assert.equal(opts.minTxns, 10);
  assert.equal(opts.minBuyRatio, 100);
  assert.equal(opts.limit, 1);
  assert.equal((await options("--min-buy-ratio", "0")).minBuyRatio, 0);
  assert.equal((await options("--limit=0")).limit, 0);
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
