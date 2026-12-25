# Multi-Chain Token Screener & MCP Server (15+ Chains)

Zero-dependency, **zero-API-key** terminal DEX screener + **native MCP server** across **15+ blockchains**: **Ethereum, Base, BNB Smart Chain, Arbitrum, Optimism, Polygon, Avalanche, Solana, Sui, TON, Blast, Linea, Sonic, and Berachain**.

[![GitHub stars](https://img.shields.io/github/stars/blixtrade/multichain-token-screener?style=flat&color=14f195)](https://github.com/blixtrade/multichain-token-screener/stargazers) ![Node 22+](https://img.shields.io/badge/node-%E2%89%A522-5FA04E?logo=node.js&logoColor=white) ![Dependencies: 0](https://img.shields.io/badge/dependencies-0-2ea44f) ![MCP Ready](https://img.shields.io/badge/MCP-ready-7c3aed) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![CI](https://github.com/blixtrade/multichain-token-screener/actions/workflows/test.yml/badge.svg)](https://github.com/blixtrade/multichain-token-screener/actions/workflows/test.yml)

## Quick start (CLI)

```bash
# Trending / active DEX tokens across ALL chains
npx -y github:blixtrade/multichain-token-screener trending --min-liq 25000 --sort vol

# Filter to Base, BSC, Ethereum, Arbitrum, Solana, Sui, or TON
npx -y github:blixtrade/multichain-token-screener trending --chain base --min-liq 10000
npx -y github:blixtrade/multichain-token-screener search PEPE --chain eth --limit 10
npx -y github:blixtrade/multichain-token-screener token 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82
```

Add `--json`, `--csv`, or `--md` for scripts, bots, and reports.

## Use as an MCP Server (Claude Desktop / Cursor / Claude Code)

```json
{
  "mcpServers": {
    "multichain-token-screener": {
      "command": "npx",
      "args": ["-y", "github:blixtrade/multichain-token-screener", "--mcp"]
    }
  }
}
```

Tools (3): `screen_trending`, `search_tokens`, `token_pairs`.

## Programmatic API

```js
import { getTrending, searchTokens, getTokenPairs } from "multichain-token-screener";

const hotBase = await getTrending({ chain: "base", minLiq: 25000, limit: 15 });
const pools = await searchTokens("BRETT", { chain: "base" });
```

Part of the free open-source **[Blix Trade](https://github.com/blixtrade)** multi-chain toolkit. MIT Licensed.
