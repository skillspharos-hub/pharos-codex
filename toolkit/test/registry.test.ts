import { describe, it, expect } from "vitest";
import { resolveDependencies, SKILLS } from "../src/registry.js";

describe("resolveDependencies", () => {
  it("returns single module with no deps", () => {
    const order = resolveDependencies("verifier");
    expect(order).toEqual(["verifier"]);
  });

  it("returns deps before module (deployer)", () => {
    const order = resolveDependencies("deployer");
    expect(order.indexOf("verifier")).toBeLessThan(
      order.indexOf("deployer")
    );
    expect(order[order.length - 1]).toBe("deployer");
  });

  it("token-studio: both deployer and verifier come before it", () => {
    const order = resolveDependencies("token-studio");
    const tsIdx = order.indexOf("token-studio");
    const dkIdx = order.indexOf("deployer");
    const cvIdx = order.indexOf("verifier");
    expect(cvIdx).toBeLessThan(tsIdx);
    expect(dkIdx).toBeLessThan(tsIdx);
  });

  it("payments: agent-wallet comes before it", () => {
    const order = resolveDependencies("payments");
    expect(order.indexOf("agent-wallet")).toBeLessThan(
      order.indexOf("payments")
    );
  });

  it("vault: verifier comes before it", () => {
    const order = resolveDependencies("vault");
    expect(order.indexOf("verifier")).toBeLessThan(
      order.indexOf("vault")
    );
    expect(order[order.length - 1]).toBe("vault");
  });

  it("no-dep modules resolve to single element", () => {
    for (const name of ["multisig", "agent-wallet"]) {
      const order = resolveDependencies(name);
      expect(order).toEqual([name]);
    }
  });

  it("throws on unknown module", () => {
    expect(() => resolveDependencies("nonexistent-module")).toThrow(
      'Unknown module: "nonexistent-module"'
    );
  });

  it("no duplicates in resolved order", () => {
    const order = resolveDependencies("token-studio");
    const unique = new Set(order);
    expect(unique.size).toBe(order.length);
  });

  it("all modules resolve without error", () => {
    for (const name of Object.keys(SKILLS)) {
      expect(() => resolveDependencies(name)).not.toThrow();
    }
  });
});
