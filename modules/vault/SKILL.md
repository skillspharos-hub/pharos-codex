---
name: pharos-vault
description: Deploy and interact with a SimpleVault (Piggy Bank) time-locked native-token vault on Pharos Network. Use this skill whenever the user wants to deploy a vault, piggy bank, time lock, lock PHRS, deposit PHRS, check lock time remaining, withdraw after lock expires, or query vault deposit and withdrawal history. Triggers on "vault", "piggy bank", "time lock", "lock PHRS", "deposit native token", "savings contract".
---

# Pharos Vault (Piggy Bank)

## Prerequisites

```bash
which forge || (echo "Install Foundry: curl -L https://foundry.paradigm.xyz | bash && foundryup" && exit 1)
which cast  || (echo "Install Foundry: curl -L https://foundry.paradigm.xyz | bash && foundryup" && exit 1)
```

Requires: `pharos-contract-verify` (auto-installed as a dependency).

Contract template in: `skills/pharos-vault/assets/vault/SimpleVault.sol`

## Network Configuration

Read from `shared/assets/networks.json`. Default: Atlantic Testnet (`chainId: 688689`).

## include _guardrails.md

See `shared/references/_guardrails.md` — complete Write Operation Pre-Check Sequence before any tx.

## Capability Index

| User Need | Capability | Detailed Instructions |
|-----------|-----------|----------------------|
| Deploy a vault / piggy bank / time-locked PHRS contract | Deploy SimpleVault | [→ vault.md#deploy-simplevault](references/vault.md#deploy-simplevault) |
| Deposit PHRS into vault | Deposit | [→ vault.md#deposit-phrs-into-the-vault](references/vault.md#deposit-phrs-into-the-vault) |
| Check vault balance | Balance check | [→ vault.md#check-vault-balance](references/vault.md#check-vault-balance) |
| Check time remaining before withdrawal / is vault locked | Time remaining | [→ vault.md#check-time-remaining](references/vault.md#check-time-remaining) |
| Withdraw PHRS after lock expires | Withdraw | [→ vault.md#withdraw-phrs-from-the-vault](references/vault.md#withdraw-phrs-from-the-vault) |
| Query deposit or withdrawal history / events | Event history | [→ vault.md#query-vault-events](references/vault.md#query-vault-events) |
| Verify vault contract on explorer | Verify | [→ vault.md#verify-simplevault](references/vault.md#verify-simplevault) |

## Guardrails for Vault Operations

**ALWAYS** check `timeLeft()` before attempting `withdraw()`. If `timeLeft()` returns > 0, **do NOT send the transaction** — tell the user how long remains.

**ALWAYS** verify `msg.sender == owner` before executing `withdraw()`.

**ALWAYS** confirm the vault address with the user before any write operation (deposit or withdraw).

**NEVER** attempt withdrawal on behalf of someone else's vault — the contract enforces `onlyOwner`, but the agent must also check.

## Security Reminders

- Complete 4-step Write Operation Pre-Check before every deploy/write (see `_guardrails.md`)
- `--value` flag is mandatory for `deposit()` — omitting it sends 0 PHRS and the call reverts
- Private key must match the deployer address to withdraw — verify with `cast wallet address --private-key $PRIVATE_KEY`
- Verify contract source after deploy via `pharos-contract-verify`
