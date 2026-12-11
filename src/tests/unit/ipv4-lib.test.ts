import { describe, expect, it } from "vitest";
import { ipToLong, longToIp, prefixToMask, isValidIpv4, isSameSubnetByPrefix } from "@/lib/ipv4";

describe("lib/ipv4", () => {
  it("round-trips addresses including the high bit", () => {
    for (const ip of ["0.0.0.0", "10.0.0.1", "192.168.1.254", "255.255.255.255"]) {
      expect(longToIp(ipToLong(ip))).toBe(ip);
    }
    expect(ipToLong("255.255.255.255")).toBe(0xffffffff);
    expect(ipToLong("128.0.0.0")).toBe(0x80000000);
  });

  it("builds masks for edge prefix lengths", () => {
    expect(prefixToMask(0)).toBe(0); // JS `<< 32` is a no-op; must be special-cased
    expect(prefixToMask(8)).toBe(0xff000000);
    expect(prefixToMask(24)).toBe(0xffffff00);
    expect(prefixToMask(32)).toBe(0xffffffff);
  });

  it("validates strict dotted quads", () => {
    expect(isValidIpv4("192.168.0.1")).toBe(true);
    expect(isValidIpv4("256.0.0.1")).toBe(false);
    expect(isValidIpv4("01.2.3.4")).toBe(false);
    expect(isValidIpv4("1.2.3")).toBe(false);
    expect(isValidIpv4("1..2.3")).toBe(false);
  });

  it("compares subnets by prefix", () => {
    expect(isSameSubnetByPrefix("192.168.1.10", "192.168.1.200", 24)).toBe(true);
    expect(isSameSubnetByPrefix("192.168.1.10", "192.168.2.10", 24)).toBe(false);
    expect(isSameSubnetByPrefix("10.0.0.1", "172.16.0.1", 0)).toBe(true);
    expect(isSameSubnetByPrefix("10.0.0.1", "10.0.0.1", 32)).toBe(true);
    expect(isSameSubnetByPrefix("bad", "10.0.0.1", 24)).toBe(false);
  });
});
