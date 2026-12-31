<p align="center">
  <img src="assets/hero.png" alt="Multi-Chain Token Screener — 15+ DEX Chains + MCP" width="100%">
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/uniswap.png" alt="uniswap" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/pancakeswap.png" alt="pancakeswap" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/ethereum.png" alt="ethereum" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/base.png" alt="base" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/bnb.png" alt="bnb" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/arbitrum.png" alt="arbitrum" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/solana.png" alt="solana" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/sui.png" alt="sui" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/ton.png" alt="ton" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/claude.svg" alt="claude" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/cursor.svg" alt="cursor" height="26">
</p>

<p align="center">
  <a href="https://github.com/blixtrade/multichain-token-screener/stargazers"><img src="https://img.shields.io/github/stars/blixtrade/multichain-token-screener?style=for-the-badge&logo=github&color=a855f7&labelColor=0b101b" alt="GitHub stars"></a>
  <a href="https://github.com/blixtrade/multichain-token-screener/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/blixtrade/multichain-token-screener/test.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=CI&labelColor=0b101b" alt="CI"></a>
  <img src="https://img.shields.io/badge/Dependencies-0-14f195?style=for-the-badge&logo=npm&logoColor=white&labelColor=0b101b" alt="0 Dependencies">
  <img src="https://img.shields.io/badge/MCP-Ready-8b5cf6?style=for-the-badge&logo=anthropic&logoColor=white&labelColor=0b101b" alt="MCP Ready">
  <img src="https://img.shields.io/badge/DEX%20Chains-15%2B-a855f7?style=for-the-badge&labelColor=0b101b" alt="15+ Chains">
  <img src="https://img.shields.io/badge/Node-%E2%89%A522-5FA04E?style=for-the-badge&logo=node.js&logoColor=white&labelColor=0b101b" alt="Node 22+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge&labelColor=0b101b" alt="MIT"></a>
</p>

<p align="center">
  <b><a href="#-quick-start">⚡ Quick Start</a></b> ·
  <b><a href="#-mcp-server">🤖 MCP Server</a></b> ·
  <b><a href="#-programmatic-api">📦 API</a></b> ·
  <b><a href="https://blixtrade.github.io">🌐 Live Web Scanner</a></b> ·  <b><a href="https://memecoinapi.com/?utm_source=github&utm_medium=readme&utm_campaign=multichain-token-screener">🔌 Memecoin API</a></b> ·

  <b><a href="https://github.com/blixtrade">🛠️ All 45+ Tools</a></b>
</p>

<p align="center">
  <img src="assets/demo.svg" alt="multichain-token-screener live terminal demo" width="880">
</p>

<p align="center">
  <b>Building a bot, scanner, or AI agent?</b> <a href="https://memecoinapi.com/?utm_source=github&utm_medium=readme&utm_campaign=multichain-token-screener"><b>memecoinapi.com</b></a> gives you 88 hosted Solana, pump.fun &amp; multi-chain endpoints + live WebSocket + hosted MCP. &nbsp;<a href="https://memecoinapi.com/keys?utm_source=github&utm_medium=readme&utm_campaign=multichain-token-screener"><b>Get an API key &rarr;</b></a>
</p>
---

## 🔎 Capabilities

- **Cross-chain trending & boosted feed** across Ethereum, Base, BNB, Arbitrum, Optimism, Polygon, Avalanche, Solana, Sui, TON, Blast, Linea, Sonic & Berachain
- **Rich filters & sorting:** `--chain`, `--min-liq`, `--min-vol`, `--min-mcap`, `--min-txns`, `--max-age-h`, `--sort vol|liq|mcap|change|txns`
- **Cross-chain search & pool explorer:** `search <query>` and `token <address>`
- **Formats:** colored terminal table, `--json`, `--csv`, `--md`, and native `--mcp` server

---

## ⚡ Quick Start

```bash
# Trending DEX pairs across all 15+ chains
npx -y github:blixtrade/multichain-token-screener trending --min-liq 25000 --sort vol

# Filter to Base, BSC, Ethereum, Arbitrum, Solana, Sui, or TON
npx -y github:blixtrade/multichain-token-screener trending --chain base --min-liq 10000 --md
npx -y github:blixtrade/multichain-token-screener search PEPE --chain eth --limit 10
npx -y github:blixtrade/multichain-token-screener token 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82
```

---

## 🤖 MCP Server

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

Tools (3): `screen_trending` · `search_tokens` · `token_pairs`.

---

## 📦 Programmatic API

```js
import { getTrending, searchTokens, getTokenPairs } from "multichain-token-screener";

const hotBase = await getTrending({ chain: "base", minLiq: 25000, limit: 15 });
const pools = await searchTokens("BRETT", { chain: "base" });
```

## 🧪 Contributing & License

Run offline tests with `npm test`. Part of **[Blix Trade](https://github.com/blixtrade)** · [SECURITY.md](SECURITY.md) · **MIT Licensed.**
