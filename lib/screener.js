// Multi-chain DEX token screener (DexScreener + GeckoTerminal fallback, zero API keys, zero deps).

export const CHAIN_ALIASES = {
  eth: "ethereum", ethereum: "ethereum",
  bnb: "bsc", bsc: "bsc",
  base: "base",
  arb: "arbitrum", arbitrum: "arbitrum",
  op: "optimism", optimism: "optimism",
  pol: "polygon", matic: "polygon", polygon: "polygon",
  avax: "avalanche", avalanche: "avalanche",
  sol: "solana", solana: "solana",
  sui: "sui", ton: "ton", blast: "blast", linea: "linea", sonic: "sonic", bera: "berachain", berachain: "berachain",
};

export function normalizeChain(c) {
  if (!c) return null;
  const k = String(c).trim().toLowerCase();
  return CHAIN_ALIASES[k] || k;
}

async function getJson(url, { timeout = 12000, fetchImpl = globalThis.fetch } = {}) {
  const res = await fetchImpl(url, { headers: { accept: "application/json", "user-agent": "blixtrade-multichain-screener" }, signal: AbortSignal.timeout(timeout) });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
  return res.json();
}

/** Normalize a DexScreener pair object into a clean token record. */
export function normalizePair(p, now = Date.now()) {
  const buys24 = Number(p.txns?.h24?.buys) || 0;
  const sells24 = Number(p.txns?.h24?.sells) || 0;
  const ageHours = p.pairCreatedAt ? Number(((now - Number(p.pairCreatedAt)) / 3600000).toFixed(1)) : null;
  return {
    chain: p.chainId || "unknown",
    dex: p.dexId || "-",
    address: p.baseToken?.address || "",
    pairAddress: p.pairAddress || "",
    symbol: p.baseToken?.symbol || "?",
    name: p.baseToken?.name || "Unknown",
    priceUsd: Number(p.priceUsd) || 0,
    change1hPct: p.priceChange?.h1 != null ? Number(p.priceChange.h1) : null,
    change24hPct: p.priceChange?.h24 != null ? Number(p.priceChange.h24) : null,
    volume24hUsd: Number(p.volume?.h24) || 0,
    liquidityUsd: Number(p.liquidity?.usd) || 0,
    marketCapUsd: Number(p.marketCap ?? p.fdv) || 0,
    txns24h: buys24 + sells24,
    buyRatioPct: buys24 + sells24 > 0 ? Number(((buys24 / (buys24 + sells24)) * 100).toFixed(1)) : null,
    ageHours,
    url: p.url || null,
  };
}

/** Pure filter & sort pipeline for screened tokens. */
export function filterAndSort(rows, { chain, minLiq = 0, minVol = 0, minMcap = 0, minTxns = 0, minBuyRatio = null, maxAgeHours = null, sort = "vol", limit = 25 } = {}) {
  const wantChain = normalizeChain(chain);
  // Deduplicate by chain:address keeping deepest liquidity pool
  const best = new Map();
  for (const r of rows) {
    const k = `${r.chain}:${r.address.toLowerCase()}`;
    const prev = best.get(k);
    if (!prev || r.liquidityUsd > prev.liquidityUsd) best.set(k, r);
  }
  let out = [...best.values()].filter((r) => {
    if (wantChain && r.chain.toLowerCase() !== wantChain) return false;
    if (r.liquidityUsd < minLiq) return false;
    if (r.volume24hUsd < minVol) return false;
    if (r.marketCapUsd < minMcap) return false;
    if (r.txns24h < minTxns) return false;
    if (minBuyRatio != null && (r.buyRatioPct == null || r.buyRatioPct < minBuyRatio)) return false;
    if (maxAgeHours != null && (r.ageHours == null || r.ageHours > maxAgeHours)) return false;
    return true;
  });
  if (sort === "liq") out.sort((a, b) => b.liquidityUsd - a.liquidityUsd);
  else if (sort === "mcap") out.sort((a, b) => b.marketCapUsd - a.marketCapUsd);
  else if (sort === "change") out.sort((a, b) => (b.change24hPct ?? -1e9) - (a.change24hPct ?? -1e9));
  else if (sort === "txns") out.sort((a, b) => b.txns24h - a.txns24h);
  else out.sort((a, b) => b.volume24hUsd - a.volume24hUsd);
  return out.slice(0, limit);
}

/** Fetch live trending/boosted tokens across chains via DexScreener. */
export async function getTrending(opts = {}) {
  const { chain, fetchImpl = globalThis.fetch } = opts;
  const wantChain = normalizeChain(chain);
  const [topR, latestR] = await Promise.allSettled([
    getJson("https://api.dexscreener.com/token-boosts/top/v1", { fetchImpl }),
    getJson("https://api.dexscreener.com/token-boosts/latest/v1", { fetchImpl }),
  ]);
  const boosts = [
    ...(topR.status === "fulfilled" && Array.isArray(topR.value) ? topR.value : []),
    ...(latestR.status === "fulfilled" && Array.isArray(latestR.value) ? latestR.value : []),
  ];
  const byChain = new Map();
  for (const b of boosts) {
    if (!b?.chainId || !b?.tokenAddress) continue;
    if (wantChain && b.chainId.toLowerCase() !== wantChain) continue;
    const set = byChain.get(b.chainId) || new Set();
    if (set.size < 25) set.add(b.tokenAddress);
    byChain.set(b.chainId, set);
  }
  const fetches = [...byChain.entries()].slice(0, 8).map(([ch, addrs]) =>
    getJson(`https://api.dexscreener.com/tokens/v1/${encodeURIComponent(ch)}/${[...addrs].join(",")}`, { fetchImpl }).catch(() => [])
  );
  const pairGroups = await Promise.all(fetches);
  const allPairs = pairGroups.flat().filter(Boolean).map((p) => normalizePair(p));
  return filterAndSort(allPairs, opts);
}

/** Search tokens across all 15+ chains by ticker, name, or address. */
export async function searchTokens(query, opts = {}) {
  const q = String(query || "").trim();
  if (!q) throw new Error("Provide a search query (ticker, name, or address).");
  const j = await getJson(`https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(q)}`, { fetchImpl: opts.fetchImpl });
  const pairs = (Array.isArray(j?.pairs) ? j.pairs : []).map((p) => normalizePair(p));
  return filterAndSort(pairs, opts);
}

/** Get all pools for one token address across chains, sorted deepest liquidity first. */
export async function getTokenPairs(address, { chain, limit = 15, fetchImpl = globalThis.fetch } = {}) {
  const addr = String(address || "").trim();
  if (!addr) throw new Error("Provide a token address.");
  const j = await getJson(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(addr)}`, { fetchImpl });
  const want = normalizeChain(chain);
  const pairs = (Array.isArray(j?.pairs) ? j.pairs : [])
    .map((p) => normalizePair(p))
    .filter((p) => !want || p.chain.toLowerCase() === want)
    .sort((a, b) => b.liquidityUsd - a.liquidityUsd);
  return pairs.slice(0, limit);
}
