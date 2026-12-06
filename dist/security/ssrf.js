const ALLOWED_PORTS = new Set(["", "80", "443"]);
const BLOCKED_HOSTNAMES = new Set([
    "localhost",
    "localhost.localdomain",
    "ip6-localhost",
    "ip6-loopback",
    "metadata.google.internal",
    "metadata",
    "instance-data",
    "kubernetes.default",
    "kubernetes.default.svc",
]);
export function isBlockedIpv4(ip) {
    const parts = ip.split(".");
    if (parts.length !== 4)
        return true;
    const nums = parts.map((p) => (/^\d+$/.test(p) ? Number(p) : NaN));
    if (nums.some((n) => Number.isNaN(n) || n < 0 || n > 255))
        return true;
    const [a, b, c] = nums;
    if (a === 0)
        return true;
    if (a === 10)
        return true;
    if (a === 100 && b >= 64 && b <= 127)
        return true;
    if (a === 127)
        return true;
    if (a === 169 && b === 254)
        return true;
    if (a === 172 && b >= 16 && b <= 31)
        return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2))
        return true;
    if (a === 192 && b === 168)
        return true;
    if (a === 198 && (b === 18 || b === 19))
        return true;
    if (a === 198 && b === 51 && c === 100)
        return true;
    if (a === 203 && b === 0 && c === 113)
        return true;
    if (a >= 224)
        return true;
    return false;
}
export function isBlockedIpv6(rawHost) {
    const clean = rawHost.replace(/^\[|\]$/g, "").toLowerCase();
    if (clean === "::" ||
        clean === "::1" ||
        clean === "0:0:0:0:0:0:0:1" ||
        clean === "0:0:0:0:0:0:0:0") {
        return true;
    }
    if (clean.startsWith("fc") || clean.startsWith("fd"))
        return true;
    if (clean.startsWith("fe8") ||
        clean.startsWith("fe9") ||
        clean.startsWith("fea") ||
        clean.startsWith("feb")) {
        return true;
    }
    if (clean.startsWith("ff"))
        return true;
    if (clean.startsWith("2001:db8"))
        return true;
    if (clean.includes("::ffff:")) {
        const tail = clean.split("::ffff:")[1] ?? "";
        if (tail.includes("."))
            return isBlockedIpv4(tail);
        const hexParts = tail.split(":");
        if (hexParts.length === 2) {
            const hi = parseInt(hexParts[0], 16);
            const lo = parseInt(hexParts[1], 16);
            if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
                return isBlockedIpv4(`${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`);
            }
        }
        return true;
    }
    return false;
}
export function validatePublicHttpUrlSync(input, options) {
    let u;
    try {
        u = new URL(input.trim());
    }
    catch {
        return { ok: false, reason: "Malformed URL" };
    }
    if (options?.requireHttps && u.protocol !== "https:") {
        return { ok: false, reason: "HTTPS URL is required" };
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") {
        return { ok: false, reason: "Unsupported URL scheme; only http and https are allowed" };
    }
    if (u.username || u.password) {
        return { ok: false, reason: "Credentials in URL are prohibited" };
    }
    if (!ALLOWED_PORTS.has(u.port)) {
        return { ok: false, reason: `Port ${u.port} is blocked; only standard ports 80 and 443 are allowed` };
    }
    const host = u.hostname.toLowerCase();
    if (!host || BLOCKED_HOSTNAMES.has(host)) {
        return { ok: false, reason: "Local or internal hostname is blocked" };
    }
    if (host.endsWith(".localhost") ||
        host.endsWith(".local") ||
        host.endsWith(".internal") ||
        host.endsWith(".home.arpa") ||
        host.endsWith(".lan")) {
        return { ok: false, reason: "Internal TLD is blocked" };
    }
    if (!host.includes(".") && !host.startsWith("[")) {
        return { ok: false, reason: "Single-label internal hostnames are blocked" };
    }
    if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
        return { ok: false, reason: "Integer or hex IP literals are blocked" };
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
        if (isBlockedIpv4(host)) {
            return { ok: false, reason: "Private, loopback, or reserved IPv4 address is blocked" };
        }
    }
    else if (host.startsWith("[") || host.includes(":")) {
        if (isBlockedIpv6(host)) {
            return { ok: false, reason: "Private, loopback, or reserved IPv6 address is blocked" };
        }
    }
    u.hash = "";
    return { ok: true, normalizedUrl: u.toString(), hostname: host };
}
