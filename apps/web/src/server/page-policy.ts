import digest from "../mcp/telemetry.sha256?raw";

// A blob frame inherits this policy as well as enforcing its own CSP.
// Bundle the reviewed pin with each release, including a rollback target.
const pin = digest.trim();
if (!/^sha256-[A-Za-z0-9+/]{43}=$/.test(pin)) throw new Error("Invalid MCP script pin");

export const pagePolicy = [
  "default-src 'self'",
  `script-src 'self' '${pin}'`,
  "style-src 'self' 'unsafe-inline'",
  "frame-src 'self' blob:",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");
