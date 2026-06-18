import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdirSync, rmSync, existsSync, readFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { installSkills, listInstalled } from "../src/install.js";
import { resolveDependencies } from "../src/registry.js";

function makeTempDir(): string {
  const dir = join(tmpdir(), `pharos-test-${Date.now()}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

describe("installSkills", () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = makeTempDir();
  });

  afterEach(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("installs verifier into .claude/skills and .agents/skills", async () => {
    const modules = resolveDependencies("verifier");
    await installSkills(modules, tmpDir);

    expect(existsSync(join(tmpDir, ".claude",  "skills", "verifier"))).toBe(true);
    expect(existsSync(join(tmpDir, ".agents", "skills", "verifier"))).toBe(true);
    expect(existsSync(join(tmpDir, ".pharos", "shared"))).toBe(true);
    expect(existsSync(join(tmpDir, "SKILL.md"))).toBe(true);
  });

  it("installs SKILL.md with Capability Index", async () => {
    const modules = resolveDependencies("verifier");
    await installSkills(modules, tmpDir);

    const content = readFileSync(join(tmpDir, "SKILL.md"), "utf-8");
    expect(content).toContain("## Capability Index");
  });

  it("idempotent: re-add does not duplicate Capability Index rows", async () => {
    const modules = resolveDependencies("verifier");

    await installSkills(modules, tmpDir);
    const content1 = readFileSync(join(tmpDir, "SKILL.md"), "utf-8");

    await installSkills(modules, tmpDir);
    const content2 = readFileSync(join(tmpDir, "SKILL.md"), "utf-8");

    expect(content1).toBe(content2);

    const rows = content2.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| User Need") && !l.startsWith("|---"));
    const rowCount1 = content1.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| User Need") && !l.startsWith("|---")).length;
    expect(rows.length).toBe(rowCount1);
  });

  it("installs token-studio with all transitive deps in both dirs", async () => {
    const modules = resolveDependencies("token-studio");
    await installSkills(modules, tmpDir);

    for (const s of modules) {
      expect(existsSync(join(tmpDir, ".claude",  "skills", s))).toBe(true);
      expect(existsSync(join(tmpDir, ".agents", "skills", s))).toBe(true);
    }
  });

  it("listInstalled returns installed modules", async () => {
    const modules = resolveDependencies("deployer");
    await installSkills(modules, tmpDir);

    const installed = listInstalled(tmpDir);
    for (const s of modules) {
      expect(installed).toContain(s);
    }
  });

  it("listInstalled returns empty for fresh dir", () => {
    const installed = listInstalled(tmpDir);
    expect(installed).toHaveLength(0);
  });

  it("installs vault with verifier dep in both dirs", async () => {
    const modules = resolveDependencies("vault");
    await installSkills(modules, tmpDir);

    for (const s of modules) {
      expect(existsSync(join(tmpDir, ".claude",  "skills", s))).toBe(true);
      expect(existsSync(join(tmpDir, ".agents", "skills", s))).toBe(true);
    }
    const content = readFileSync(join(tmpDir, "SKILL.md"), "utf-8");
    expect(content).toContain("vault");
    expect(content).toContain("SimpleVault");
  });
});
