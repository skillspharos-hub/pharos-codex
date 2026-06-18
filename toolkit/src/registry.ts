export interface SkillMeta {
  name: string;
  description: string;
  dependsOn: string[];
  keywords: string[];
}

export const SKILLS: Record<string, SkillMeta> = {
  "verifier": {
    name: "verifier",
    description: "Verify deployed contracts on Pharos via Blockscout. Handles constructor args, compiler flags, retry on indexer delay.",
    dependsOn: [],
    keywords: ["verify", "blockscout", "sourcecode"],
  },
  "deployer": {
    name: "deployer",
    description: "Deploy contracts using forge script or deterministic CREATE2/CREATE3 for same-address-across-networks.",
    dependsOn: ["verifier"],
    keywords: ["deploy", "forge", "create2", "create3", "deterministic"],
  },
  "token-studio": {
    name: "token-studio",
    description: "Deploy ERC20/ERC721/ERC1155 tokens with OZ contracts. Mint, burn, pause, transfer ownership.",
    dependsOn: ["deployer", "verifier"],
    keywords: ["token", "erc20", "erc721", "erc1155", "nft", "mint"],
  },
  "multisig": {
    name: "multisig",
    description: "Deploy and manage Gnosis Safe multisig wallets. Treasury management, ownership transfer.",
    dependsOn: [],
    keywords: ["safe", "multisig", "gnosis", "treasury", "owners"],
  },
  "agent-wallet": {
    name: "agent-wallet",
    description: "Autonomous agent wallet safety layer. Balance preflight, gas estimation, nonce management, spend caps, allowlists.",
    dependsOn: [],
    keywords: ["wallet", "balance", "gas", "nonce", "spend-cap", "allowlist"],
  },
  "payments": {
    name: "payments",
    description: "Full x402 HTTP micropayment stack. Monetize endpoints (server) and pay autonomously (client) on Pharos.",
    dependsOn: ["agent-wallet"],
    keywords: ["x402", "payments", "micropayments", "monetize", "http-402"],
  },
  "vault": {
    name: "vault",
    description: "Deploy a time-locked native-token vault (Piggy Bank). Deposit PHRS, check time remaining, withdraw after lock expires.",
    dependsOn: ["verifier"],
    keywords: ["vault", "piggy bank", "timelock", "lock PHRS", "deposit", "withdraw", "savings"],
  },
};

/**
 * Topological sort: resolve dependency graph for a module.
 * Returns install order: dependencies first, then the module itself.
 */
export function resolveDependencies(skillName: string): string[] {
  if (!SKILLS[skillName]) {
    throw new Error(`Unknown module: "${skillName}". Run "pharos-codex list" to see available modules.`);
  }

  const order: string[] = [];
  const visited = new Set<string>();
  const inStack = new Set<string>();

  function visit(name: string): void {
    if (inStack.has(name)) {
      throw new Error(`Circular dependency detected: ${name}`);
    }
    if (visited.has(name)) return;

    inStack.add(name);

    const skill = SKILLS[name];
    if (!skill) {
      throw new Error(`Dependency "${name}" not found in registry`);
    }

    for (const dep of skill.dependsOn) {
      visit(dep);
    }

    inStack.delete(name);
    visited.add(name);
    order.push(name);
  }

  visit(skillName);
  return order;
}

/** Topological sort of the entire module graph — deduped, deps first. */
export function resolveAll(): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const skillName of Object.keys(SKILLS)) {
    for (const name of resolveDependencies(skillName)) {
      if (!seen.has(name)) {
        seen.add(name);
        result.push(name);
      }
    }
  }
  return result;
}
