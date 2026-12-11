/**
 * Fast 32-bit IPv4 helpers for the simulation/forwarding hot paths.
 *
 * These assume already-validated dotted-quad input. For user-facing parsing and
 * validation (CIDR studio), use `features/cidr/ipv4-parser.ts` instead.
 */

/** Dotted-quad → unsigned 32-bit integer. */
export function ipToLong(ip: string): number {
  return ip.split(".").reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
}

/** Unsigned 32-bit integer → dotted-quad. */
export function longToIp(long: number): string {
  return [(long >>> 24) & 255, (long >>> 16) & 255, (long >>> 8) & 255, long & 255].join(".");
}

/**
 * Prefix length (0–32) → unsigned netmask.
 * `/0` is special-cased: JS masks shift counts to 5 bits, so `x << 32` is a no-op.
 */
export function prefixToMask(prefixLength: number): number {
  if (prefixLength <= 0) return 0;
  if (prefixLength >= 32) return 0xffffffff;
  return (0xffffffff << (32 - prefixLength)) >>> 0;
}

/** Strict dotted-quad check (no leading zeros, each octet 0–255). */
export function isValidIpv4(ip: string): boolean {
  const parts = ip.split(".");
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    const num = Number(part);
    return part !== "" && !isNaN(num) && num >= 0 && num <= 255 && part === num.toString();
  });
}

/** True when both addresses fall in the same network for the given prefix length. */
export function isSameSubnetByPrefix(ip1: string, ip2: string, prefixLength: number): boolean {
  if (!isValidIpv4(ip1) || !isValidIpv4(ip2)) return false;
  const mask = prefixToMask(prefixLength);
  return ((ipToLong(ip1) & mask) >>> 0) === ((ipToLong(ip2) & mask) >>> 0);
}
