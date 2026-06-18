# Vault Operation Instructions

Detailed instructions for deploying and interacting with the SimpleVault (Piggy Bank)
contract on Pharos Network. Covers three key EVM concepts:

- Sending native PHRS with `--value`
- Using `block.timestamp` for time locks
- Querying on-chain history with `cast logs`

> **Network Configuration**: The `<rpc>` in all commands is the `rpcUrl` from
> `shared/assets/networks.json`. Defaults to Atlantic Testnet (chain 688689).
>
> **Private Key**: All write operations pass the key via `--private-key $PRIVATE_KEY`.
> Never hardcode it.

---

## Deploy SimpleVault

### Overview

SimpleVault is a piggy bank contract. The deployer sets a lock duration in seconds
at deploy time. Any PHRS deposited is locked until `unlockTime = deploy_time + duration`.
Only the deployer address can call `withdraw()` once the lock expires.

### Step 1: Copy Contract to User Project

```bash
cp <skill_assets_path>/vault/SimpleVault.sol <user_project>/src/vault/SimpleVault.sol
```

### Step 2: Generate Deployment Script

Generate `script/DeploySimpleVault.s.sol` in the user's project:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "../src/vault/SimpleVault.sol";

contract DeploySimpleVault is Script {
    function run() external {
        uint256 lockDurationSeconds = <LOCK_DURATION>;
        string memory vaultLabel    = "<VAULT_LABEL>";

        vm.startBroadcast();
        SimpleVault vault = new SimpleVault(lockDurationSeconds, vaultLabel);
        console.log("=== Deploy Result ===");
        console.log("Vault address:", address(vault));
        console.log("Owner:        ", vault.owner());
        console.log("Unlock time:  ", vault.unlockTime());
        console.log("Lock duration:", lockDurationSeconds, "seconds");
        console.log("Label:        ", vault.label());
        vm.stopBroadcast();
    }
}
```

Replace `<LOCK_DURATION>` with seconds (e.g., `3600` = 1 hour, `86400` = 1 day) and
`<VAULT_LABEL>` with a short descriptive name like `"My Savings"`.

### Step 3: Execute Deployment

**Command Template**

```bash
forge script script/DeploySimpleVault.s.sol:DeploySimpleVault \
  --rpc-url <rpc> \
  --private-key $PRIVATE_KEY \
  --broadcast \
  --legacy
```

**Parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `<LOCK_DURATION>` | uint256 | Yes | Lock duration in seconds. `3600` = 1 h, `86400` = 1 day |
| `<VAULT_LABEL>` | string | Yes | Human-readable label for the vault (stored on-chain) |
| `--rpc-url` | string | Yes | RPC URL from `shared/assets/networks.json` |
| `--private-key` | string | Yes | Deployer private key via `$PRIVATE_KEY` |
| `--legacy` | flag | Yes | Required for Pharos Network (non-EIP-1559 gas pricing) |

**Output Parsing**

| Field | Description |
|-------|-------------|
| `Vault address:` | Deployed contract address — save this for all future interactions |
| `Owner:` | Address that can withdraw; must match your wallet |
| `Unlock time:` | Unix timestamp when withdrawal becomes allowed |

**Error Handling**

| Error | Cause | Fix |
|-------|-------|-----|
| `compiler error` | Contract not found or wrong path | Confirm `src/vault/SimpleVault.sol` exists |
| `insufficient funds` | Not enough PHRS for gas | Check balance: `cast balance <addr> --rpc-url <rpc> --ether` |
| `connection refused` | Bad or missing `--rpc-url` | Confirm RPC URL from `networks.json` |
| `Transaction dropped from mempool` | Gas too low or pending nonce | Add `--legacy` flag, retry |

> **Agent Guidelines:**
> 1. Complete Write Operation Pre-Check (see `_guardrails.md`)
> 2. Ask user for lock duration (suggest `3600` = 1 hour as default) and an optional label
> 3. Copy `assets/vault/SimpleVault.sol` to user project at `src/vault/SimpleVault.sol`
> 4. Check deployer balance: `cast balance <deployer> --rpc-url <rpc> --ether`
> 5. Generate `script/DeploySimpleVault.s.sol` with the lock duration and label filled in
> 6. Run `forge script` with `--rpc-url`, `--private-key $PRIVATE_KEY`, `--broadcast`, `--legacy`
> 7. Extract vault address from output
> 8. Show block explorer link: `<explorerUrl>/address/<vaultAddress>`
> 9. Offer to verify the contract (see [Verify SimpleVault](#verify-simplevault))

---

## Verify SimpleVault

**Command Template**

```bash
forge verify-contract <vault_address> src/vault/SimpleVault.sol:SimpleVault \
  --chain-id <chain_id> \
  --verifier-url <explorer_api_url>/v1/explorer/command_api/contract \
  --verifier blockscout \
  --constructor-args $(cast abi-encode "constructor(uint256,string)" <lock_duration> "<vault_label>")
```

**Parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `<vault_address>` | address | Yes | Deployed vault contract address |
| `<chain_id>` | uint256 | Yes | From `chainId` in `shared/assets/networks.json` |
| `<explorer_api_url>` | string | Yes | From `explorerApiUrl` in `shared/assets/networks.json` |
| `<lock_duration>` | uint256 | Yes | Same value used during deployment |
| `<vault_label>` | string | Yes | Same label used during deployment |

**Output Parsing**

| Field | Description |
|-------|-------------|
| `Contract successfully verified` | Verification succeeded |
| `Verification failed` | See Error Handling below |

**Error Handling**

| Error | Cause | Fix |
|-------|-------|-----|
| `contract not found` | Explorer hasn't indexed tx yet | Wait 10–15 seconds and retry |
| `constructor arguments mismatch` | Wrong args encoding | Confirm `lock_duration` and `vault_label` match deploy values |
| `compiler version mismatch` | Source/verifier mismatch | Ensure `foundry.toml` solc matches what was used to deploy |

> **Agent Guidelines:** Wait at least 10 seconds after deploy before verifying.
> If verification fails with "contract not found", retry once more after 15 seconds.

---

## Deposit PHRS into the Vault

**Command Template**

```bash
cast send <vault_address> "deposit()" \
  --value <amount>ether \
  --private-key $PRIVATE_KEY \
  --rpc-url <rpc> \
  --legacy
```

**Parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `<vault_address>` | address | Yes | Vault contract address from deployment |
| `<amount>` | number | Yes | PHRS to deposit. Examples: `0.1`, `1`, `10` |
| `--value` | flag | Yes | **Mandatory.** Sends native PHRS with the call. Omitting causes revert. |
| `--private-key` | string | Yes | Sender's private key via `$PRIVATE_KEY` |
| `--rpc-url` | string | Yes | RPC URL from `shared/assets/networks.json` |
| `--legacy` | flag | Yes | Required for Pharos Network |

**Output Parsing**

| Field | Description |
|-------|-------------|
| `status` | `1` = success, `0` = failed |
| `transactionHash` | Use to look up the `Deposited` event on the explorer |

**Error Handling**

| Error | Cause | Fix |
|-------|-------|-----|
| `execution reverted: SimpleVault: must send PHRS` | `--value` flag missing or 0 | Add `--value <amount>ether` to the command |
| `insufficient funds` | Wallet balance too low | Check: `cast balance <addr> --rpc-url <rpc> --ether` |
| `invalid address` | Wrong vault address | Confirm address is `0x` + 40 hex chars |

> **Agent Guidelines:** Complete Write Operation Pre-Check before sending.
> Check wallet balance first. After success, show:
> `<explorerUrl>/tx/<txHash>` and remind user of the unlock time.

---

## Check Vault Balance

**Command Template**

```bash
cast call <vault_address> "getBalance()(uint256)" --rpc-url <rpc>
```

**Parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `<vault_address>` | address | Yes | Vault contract address |
| `--rpc-url` | string | Yes | RPC URL from `shared/assets/networks.json` |

**Output Parsing**

| Field | Description |
|-------|-------------|
| Raw uint256 | Balance in wei — convert to PHRS: `cast --from-wei <value>` |

**Error Handling**

| Error | Cause | Fix |
|-------|-------|-----|
| Empty return | No contract at that address | Confirm vault address is correct |
| `invalid address` | Wrong address format | Ensure address starts with `0x` and is 42 chars total |

---

## Check Time Remaining

**Command Template**

```bash
cast call <vault_address> "timeLeft()(uint256)" --rpc-url <rpc>
```

**Parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `<vault_address>` | address | Yes | Vault contract address |
| `--rpc-url` | string | Yes | RPC URL from `shared/assets/networks.json` |

**Output Parsing**

| Value | Meaning |
|-------|---------|
| `0` | Vault is unlocked — withdrawal is allowed |
| Any positive number | Seconds remaining until withdrawal is allowed |

**Error Handling**

| Error | Cause | Fix |
|-------|-------|-----|
| Empty return | No contract at that address | Confirm vault address is correct |

> **Agent Guidelines:** Convert seconds to human-readable form:
> e.g., "47 minutes 12 seconds remaining" or "Vault is unlocked — you can withdraw now."
> Also show the absolute unlock timestamp:
> `cast call <vault_address> "unlockTime()(uint256)" --rpc-url <rpc>`

---

## Withdraw PHRS from the Vault

**Command Template**

```bash
cast send <vault_address> "withdraw()" \
  --private-key $PRIVATE_KEY \
  --rpc-url <rpc> \
  --legacy
```

**Parameters**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `<vault_address>` | address | Yes | Vault contract address |
| `--private-key` | string | Yes | Must be the **owner's** key (the deployer). Only the deployer can withdraw. |
| `--rpc-url` | string | Yes | RPC URL from `shared/assets/networks.json` |
| `--legacy` | flag | Yes | Required for Pharos Network |

**Output Parsing**

| Field | Description |
|-------|-------------|
| `status` | `1` = success, `0` = failed |
| `transactionHash` | Use to look up the `Withdrawn` event on the explorer |

**Error Handling**

| Error | Cause | Fix |
|-------|-------|-----|
| `execution reverted: SimpleVault: still locked` | Lock has not expired | Run `timeLeft()` to see remaining seconds — do NOT retry until it returns 0 |
| `execution reverted: SimpleVault: not owner` | Wrong private key | Confirm `$PRIVATE_KEY` matches the deployer wallet |
| `execution reverted: SimpleVault: nothing to withdraw` | Vault balance is 0 | Deposit PHRS first |
| `insufficient funds` | Not enough gas | Check wallet PHRS balance |

> **Agent Guidelines:**
> 1. **Always** run `timeLeft()` before attempting `withdraw()`
> 2. If `timeLeft()` > 0, tell the user how long to wait and **do NOT send** the transaction
> 3. Only proceed when `timeLeft()` returns `0`
> 4. After success show: `<explorerUrl>/tx/<txHash>`

---

## Query Vault Events

### Query Deposit History

**Command Template**

```bash
cast logs \
  --rpc-url <rpc> \
  --address <vault_address> \
  "Deposited(address,uint256,uint256)"
```

**Output Parsing**

| Field | Description |
|-------|-------------|
| `topics[1]` | Depositor address (indexed, first 32 bytes) |
| `data` bytes 0–31 | Amount deposited in wei — divide by 10^18 for PHRS |
| `data` bytes 32–63 | Unlock time as Unix timestamp |
| `blockNumber` | Block where deposit occurred |
| `transactionHash` | Deposit transaction hash |

### Query Withdrawal History

**Command Template**

```bash
cast logs \
  --rpc-url <rpc> \
  --address <vault_address> \
  "Withdrawn(address,uint256)"
```

**Output Parsing**

| Field | Description |
|-------|-------------|
| `topics[1]` | Owner address (indexed) |
| `data` bytes 0–31 | Amount withdrawn in wei — divide by 10^18 for PHRS |

**Error Handling**

| Error | Cause | Fix |
|-------|-------|-----|
| Empty result | No events emitted yet | Tell user no activity on this vault yet |
| `invalid address` | Wrong vault address format | Confirm address is `0x` + 40 hex chars |
| Connection timeout | RPC unreachable | Verify RPC URL from `networks.json` |

> **Agent Guidelines:**
> - Convert wei amounts to PHRS (divide by 10^18)
> - Convert Unix timestamps to human-readable dates
> - Include explorer links: `<explorerUrl>/tx/<txHash>` for each event
> - If no logs returned, clearly state no activity has occurred yet
