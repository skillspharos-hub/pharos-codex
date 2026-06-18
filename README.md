<div align="center">

# Pharos Codex

**Composable on-chain modules for AI agents on Pharos Network**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)
[![Solidity](https://img.shields.io/badge/solidity-0.8.35-blue)](https://soliditylang.org)
[![Tests](https://img.shields.io/badge/tests-24%20passing-brightgreen)](#development)
[![Network](https://img.shields.io/badge/network-Pharos%20Atlantic-purple)](https://atlantic.pharosscan.xyz)

</div>

---

Pharos Codex is a library of **installable AI agent modules** for the Pharos Network. Each module teaches an AI agent — Claude Code, Cursor, Windsurf, opencode — exactly how to deploy contracts, move value, manage wallets, and operate on-chain on Pharos, with built-in safety guardrails that can't be skipped.

```
User: "Deploy a vault with a 1 hour lock on Pharos"
        ↓
Agent reads SKILL.md → finds "Deploy SimpleVault" in Capability Index
        ↓
Agent reads modules/vault/references/vault.md → Deploy section
        ↓
Agent follows Agent Guidelines: preflight → simulate → broadcast
        ↓
Vault is live. Explorer link printed. Verification offered.
```

---

## Modules

```
verifier     ─────────────────────────────── no deps
deployer     ──→ verifier
token-studio ──→ deployer + verifier
multisig     ─────────────────────────────── no deps
agent-wallet ─────────────────────────────── no deps
payments     ──→ agent-wallet
vault        ──→ verifier
```

| Module | What it does |
|--------|-------------|
| [`verifier`](modules/verifier/) | Verify any deployed contract on Pharos via Blockscout. Handles constructor args, compiler flags, and indexer retry logic. |
| [`deployer`](modules/deployer/) | Deploy contracts via `forge script` or deterministic CREATE2/CREATE3 for same-address-across-networks. Always dry-runs before broadcast. |
| [`token-studio`](modules/token-studio/) | Deploy ERC20, ERC721, and ERC1155 tokens using audited OpenZeppelin v5. Mint, burn, pause, transfer ownership — with guardrails against dangerous combinations. |
| [`multisig`](modules/multisig/) | Deploy and manage Gnosis Safe multisig wallets. Treasury management, owner rotation, threshold changes, and contract ownership transfer to Safe. |
| [`agent-wallet`](modules/agent-wallet/) | Safety layer for any transacting agent. Balance preflight, gas estimation, nonce management, per-session spend caps, and recipient allowlists. |
| [`payments`](modules/payments/) | Full x402 HTTP micropayment stack. Monetize Express endpoints (server) and pay autonomously (client) — spend caps and idempotency included. |
| [`vault`](modules/vault/) | Deploy a time-locked native-token vault (Piggy Bank). Deposit PHRS, check time remaining, withdraw after lock expires, query full event history. |

---

## Quick Start

### Install a module

```bash
npx pharos-codex add vault
```

Installs the `vault` module and its dependency (`verifier`) into your project. The CLI will prompt for your editor and install scope.

### Install all modules

```bash
npx pharos-codex add-all --yes
```

### Other commands

```bash
npx pharos-codex list                  # list all available modules
npx pharos-codex info token-studio     # show module details + dependency tree
npx pharos-codex add vault --dir ./my-project   # install to specific directory
```

### What gets installed

```
<your-project>/
├── SKILL.md                        ← merged Capability Index (all installed modules)
├── .claude/skills/<module>/        ← Claude Code discovery path
├── .agents/skills/<module>/        ← Cursor / Windsurf / opencode discovery path
└── .pharos/
    └── shared/
        ├── assets/
        │   ├── networks.json       ← Pharos RPC URLs, chain IDs, explorer URLs
        │   ├── tokens.json         ← canonical token registry
        │   └── canonical-contracts.json
        └── references/
            └── _guardrails.md      ← mandatory pre-check protocol for all writes
```

---

## Vault — End-to-End Example

Install and test the vault module in 5 prompts:

```bash
npx pharos-codex add vault --yes
export PRIVATE_KEY=0xYourPrivateKey
claude   # or open Cursor / Windsurf
```

```
> Deploy a Simple Vault on Pharos with a 2 hour lock, label "Hackathon Savings"
> Deposit 0.1 PHRS into vault at 0x<address>
> How much time is left on my vault at 0x<address>?
> Show me the deposit history for vault 0x<address>
> Withdraw from my vault at 0x<address>
```

The agent checks `timeLeft()` automatically before any withdrawal and **refuses to send the transaction** if the lock has not expired.

---

## Networks

| Network | Chain ID | RPC | Explorer |
|---------|----------|-----|----------|
| Atlantic Testnet *(default)* | `688689` | `https://atlantic.dplabs-internal.com` | [atlantic.pharosscan.xyz](https://atlantic.pharosscan.xyz) |
| Pacific Mainnet | `1672` | `https://rpc.pharos.xyz` | [pharosscan.xyz](https://www.pharosscan.xyz) |

> **All modules default to Atlantic Testnet.** Mainnet writes require an explicit `"This is a MAINNET transaction"` confirmation — this gate cannot be skipped or suppressed.

---

## Safety Guardrails

Every module enforces these rules — they are read from `_guardrails.md` before every write operation:

1. **Foundry check** — `which cast && which forge` before any command. Prints install instructions if missing.
2. **Explicit private key** — `--private-key $PRIVATE_KEY` always. Never auto-read from env, never hardcoded, never logged.
3. **4-step pre-check** — derive sender address → confirm chain ID → verify balance covers value + gas → simulate → then broadcast.
4. **Testnet default + mainnet gate** — default to testnet; mainnet requires explicit typed confirmation per session.
5. **Explorer link on every tx** — `<explorer>/tx/<hash>` and `<explorer>/address/<addr>` output after every broadcast.
6. **No infinite approvals** — exact amounts only unless the user explicitly types `CONFIRM INFINITE APPROVAL`.
7. **Spend caps** — per-session spend limits tracked via `agent-wallet` module.

---

## Project Structure

```
pharos-codex/
├── modules/                    ← installable AI agent modules
│   ├── agent-wallet/           ← wallet safety layer
│   ├── verifier/               ← Blockscout contract verification
│   ├── deployer/               ← forge script + CREATE2/CREATE3
│   ├── token-studio/           ← ERC20 / ERC721 / ERC1155
│   ├── multisig/               ← Gnosis Safe management
│   ├── payments/               ← x402 micropayment stack
│   └── vault/                  ← time-locked PHRS vault
│       ├── SKILL.md            ← Capability Index (agent entry point)
│       ├── skill.json          ← metadata + dependency declarations
│       ├── references/         ← detailed command specs per operation
│       └── assets/             ← contract templates, scripts
├── onchain/                    ← Solidity contracts (Foundry project)
│   ├── src/
│   │   ├── SimpleVault.sol     ← time-locked native vault
│   │   ├── StandardERC20.sol   ← ERC20 + Burnable + Pausable + Capped
│   │   ├── StandardERC721.sol  ← ERC721 + URIStorage + Pausable
│   │   ├── StandardERC1155.sol ← ERC1155 + Pausable + Supply
│   │   └── SpendLimitGuard.sol ← Gnosis Safe spend cap guard
│   ├── script/                 ← deployment scripts
│   └── test/                   ← 26 Solidity tests
├── toolkit/                    ← CLI installer (TypeScript)
│   ├── src/
│   │   ├── index.ts            ← CLI commands: list, info, add, add-all
│   │   ├── registry.ts         ← module registry + dependency resolver
│   │   ├── install.ts          ← install logic (copies to .claude/ + .agents/)
│   │   └── merge-skill-md.ts   ← merges Capability Index tables, deduplicates
│   └── test/                   ← 24 CLI tests (vitest)
└── base/                       ← shared assets (networks, tokens, guardrails)
    ├── assets/
    │   ├── networks.json
    │   ├── tokens.json
    │   └── canonical-contracts.json
    └── references/
        └── _guardrails.md
```

---

## Contracts

All contracts in `onchain/src/`, compiled with **solc 0.8.35**, `via-ir`, 200 optimizer runs, OpenZeppelin v5.6.1.

| Contract | Description |
|----------|-------------|
| `SimpleVault.sol` | Time-locked native-token vault — deposit, time-check, withdraw, event history |
| `StandardERC20.sol` | ERC20 + Burnable + Pausable + Capped + Ownable |
| `StandardERC721.sol` | ERC721 + URIStorage + Pausable + Ownable |
| `StandardERC1155.sol` | ERC1155 + Pausable + Supply + Ownable |
| `SpendLimitGuard.sol` | Gnosis Safe Guard — per-period cumulative spend cap |

> Reference implementations. Audit before production use.

---

## Development

**Requirements:** [Foundry](https://getfoundry.sh) · Node.js ≥ 20

```bash
# Install dependencies
npm install

# Run CLI tests (24 tests)
npm test

# Build CLI
npm run build

# Solidity — compile
cd onchain && forge build

# Solidity — test (26 tests)
cd onchain && forge test -v

# End-to-end install test
npx pharos-codex add vault --dir ./demo --yes
```

---

## How a Module Works

Each module is a folder with three parts:

**`SKILL.md`** — the agent's entry point. Contains a Capability Index table that maps user intent to the right reference file:

| User Need | Capability | Detailed Instructions |
|-----------|-----------|----------------------|
| Deploy a vault | Deploy SimpleVault | → `vault.md#deploy-simplevault` |
| Deposit PHRS | Deposit | → `vault.md#deposit-phrs-into-the-vault` |
| ... | ... | ... |

**`references/*.md`** — detailed command specs. Every operation follows a 4-part structure:
1. **Command Template** — exact `cast`/`forge` command with `<placeholders>`
2. **Parameters table** — what each placeholder means
3. **Output Parsing** — what fields to extract from terminal output
4. **Error Handling** — known errors and how to recover

**`assets/`** — contract source files, `.env` templates, and scripts the agent copies into the user's project.

---

## Resources

- [Pharos Network Docs](https://docs.pharos.xyz)
- [Foundry Book](https://book.getfoundry.sh)
- [OpenZeppelin Contracts v5](https://docs.openzeppelin.com/contracts/5.x/)
- [x402 Protocol](https://x402.org)
- [Gnosis Safe Docs](https://docs.safe.global)
