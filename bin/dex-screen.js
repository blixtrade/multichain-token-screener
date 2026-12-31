#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { getTokenPairs, getTrending, searchTokens } from "../lib/screener.js";
import { startMcpServer } from "../lib/mcp.js";

const SORT_FIELDS = ["vol", "liq", "mcap", "change", "txns"];

const HELP = `multichain-token-screener: zero-dependency 15-chain DEX screener & MCP server (zero API keys)

Usage:
  dex-screen trending [--chain base|bsc|eth|sol|arb|sui|ton] [--min-liq 10000] [--min-vol 50000] [--sort ${SORT_FIELDS.join("|")}]
  dex-screen search <query> [--chain <name>] [--limit 20]
  dex-screen token <address> [--chain <name>]
  dex-screen --mcp

Options:
  --chain <name>      Filter by chain (eth, bsc, base, arb, op, polygon, avax, sol, sui, ton, blast, linea, sonic)
  --min-liq <usd>     Minimum liquidity USD
  --min-vol <usd>     Minimum 24h volume USD
  --min-mcap <usd>    Minimum market cap USD
  --min-txns <n>      Minimum 24h transactions (buys + sells)
  --min-buy-ratio <p> Minimum buy ratio % (0-100)
  --max-age-h <hrs>   Maximum pair age in hours
  --sort <field>      ${SORT_FIELDS.join(" | ")} (default vol)
  --limit <n>         Max rows (non-negative integer, default 20)
  --json / --csv / --md
  --mcp               Start zero-key MCP stdio server for Claude Desktop / Cursor
  --version, -v       Show version
  --help, -h          Show help
`;

function parseArgs(argv) {
  const out = { _: [] };
  const bools = new Set(["json", "csv", "md", "mcp", "help", "version"]);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h") { out.help = true; continue; }
    if (a === "-v") { out.version = true; continue; }
    if (!a.startsWith("--")) { out._.push(a); continue; }
    const eq = a.indexOf("=");
    if (eq > 2) { out[a.slice(2, eq)] = a.slice(eq + 1); continue; }
    const k = a.slice(2);
    const next = argv[i + 1];
    if (bools.has(k) || next === undefined || next.startsWith("--")) out[k] = true;
    else { out[k] = next; i++; }
  }
  return out;
}

function numericFlag(args, name, fallback) {
  const raw = args[name];
  if (raw === undefined) return fallback;
  const value = typeof raw === "string" && raw.trim() ? Number(raw) : NaN;
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`--${name} must be a finite non-negative number.`);
  }
  if (name === "limit" && !Number.isSafeInteger(value)) throw new Error("--limit must be a non-negative safe integer.");
  if (name === "min-buy-ratio" && value > 100) throw new Error("--min-buy-ratio must be a number from 0 to 100.");
  return value;
}

const usd = (n) => {
  n = Number(n);
  if (!Number.isFinite(n)) return "-";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
};
const px = (n) => (n >= 1 ? `$${n.toFixed(2)}` : n > 0 ? `$${n.toPrecision(4)}` : "-");
const pct = (n) => (n == null ? "-" : `${n >= 0 ? "+" : ""}${n.toFixed(1)}%`);

function formatRows(rows, md = false) {
  if (!rows.length) return "No tokens matched your filters.";
  const headers = ["CHAIN", "TICKER", "PRICE", "24H", "VOL 24H", "LIQ", "MCAP", "DEX", "ADDRESS"];
  const cells = rows.map((r) => [r.chain, r.symbol, px(r.priceUsd), pct(r.change24hPct), usd(r.volume24hUsd), usd(r.liquidityUsd), usd(r.marketCapUsd), r.dex, r.address.slice(0, 12) + "…"]);
  if (md) return [`| ${headers.join(" | ")} |`, `| ${headers.map(() => "---").join(" | ")} |`, ...cells.map((c) => `| ${c.join(" | ")} |`)].join("\n");
  const w = headers.map((h, i) => Math.max(h.length, ...cells.map((c) => c[i].length)));
  const fmt = (arr) => arr.map((v, i) => v.padEnd(w[i])).join("  ");
  return [fmt(headers), w.map((n) => "-".repeat(n)).join("  "), ...cells.map(fmt)].join("\n");
}

function toCsv(rows) {
  const esc = (v) => { const s = String(v ?? ""); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const h = ["chain", "dex", "symbol", "name", "priceUsd", "change24hPct", "volume24hUsd", "liquidityUsd", "marketCapUsd", "txns24h", "address"];
  return [h.join(","), ...rows.map((r) => h.map((k) => esc(r[k] ?? "")).join(","))].join("\n");
}

export function buildMcpTools(api = { getTrending, searchTokens, getTokenPairs }) {
  return [
    {
      name: "screen_trending",
      description: "Screen trending/boosted DEX tokens across 15+ chains (Ethereum, Base, BNB, Arbitrum, Solana, Sui, TON) with liquidity, volume, market cap, and age filters. Zero API keys.",
      inputSchema: {
        type: "object",
        properties: {
          chain: { type: "string", description: "Optional chain filter (eth, bsc, base, arb, sol, sui, ton)." },
          minLiq: { type: "number" },
          minVol: { type: "number" },
          minMcap: { type: "number" },
          minTxns: { type: "number", description: "Minimum 24h transactions (buys + sells)." },
          minBuyRatio: { type: "number", description: "Minimum 24h buy ratio percentage (0-100)." },
          sort: { type: "string", enum: [...SORT_FIELDS] },
          limit: { type: "number" },
        },
      },
      handler: async (args) => api.getTrending(args),
    },
    {
      name: "search_tokens",
      description: "Search DEX tokens by ticker, name, or address across all 15+ blockchains.",
      inputSchema: {
        type: "object",
        properties: { query: { type: "string" }, chain: { type: "string" }, limit: { type: "number" } },
        required: ["query"],
      },
      handler: async ({ query, chain, limit = 15 }) => api.searchTokens(query, { chain, limit }),
    },
    {
      name: "token_pairs",
      description: "List all DEX liquidity pools for a token address across chains, sorted deepest liquidity first.",
      inputSchema: {
        type: "object",
        properties: { address: { type: "string" }, chain: { type: "string" }, limit: { type: "number" } },
        required: ["address"],
      },
      handler: async ({ address, chain, limit = 10 }) => api.getTokenPairs(address, { chain, limit }),
    },
  ];
}

export async function run(argv, { api = { getTrending, searchTokens, getTokenPairs }, log = console.log, exit = process.exit, mcpStarter = startMcpServer } = {}) {
  const args = parseArgs(argv);
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  if (args.version) { log(pkg.version); return []; }
  if (args.mcp) { mcpStarter({ serverInfo: { name: "multichain-token-screener", version: pkg.version }, tools: buildMcpTools(api) }); return []; }
  if (args.help) { log(HELP); exit(0); return []; }

  const cmd = (args._[0] || "trending").toLowerCase();
  const sort = args.sort ?? "vol";
  if (!SORT_FIELDS.includes(sort)) throw new Error(`--sort must be one of ${SORT_FIELDS.join(", ")}.`);
  const opts = {
    chain: args.chain,
    minLiq: numericFlag(args, "min-liq", 0),
    minVol: numericFlag(args, "min-vol", 0),
    minMcap: numericFlag(args, "min-mcap", 0),
    minTxns: numericFlag(args, "min-txns", 0),
    minBuyRatio: numericFlag(args, "min-buy-ratio", null),
    maxAgeHours: args["max-age-h"] != null ? Number(args["max-age-h"]) : null,
    sort,
    limit: numericFlag(args, "limit", 20),
  };

  let rows;
  if (cmd === "trending") rows = await api.getTrending(opts);
  else if (cmd === "search") rows = await api.searchTokens(args._.slice(1).join(" "), opts);
  else if (cmd === "token") rows = await api.getTokenPairs(args._[1], opts);
  else throw new Error(`Unknown command "${cmd}". Use trending, search <q>, or token <addr>.`);

  if (args.json) log(JSON.stringify(rows, null, 2));
  else if (args.csv) log(toCsv(rows));
  else log(formatRows(rows, Boolean(args.md)));
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  run(process.argv.slice(2)).catch((e) => { console.error("Error:", e?.message || e); process.exit(1); });
}
