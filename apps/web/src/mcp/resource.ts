import type { TelemetryAnalysis } from "@genui-lab/domain";
import html from "./telemetry.html?raw";

export const resource = {
  uri: "ui://genui-lab/telemetry.html",
  mimeType: "text/html;profile=mcp-app",
  text: html,
  _meta: { ui: { csp: { connectDomains: [], resourceDomains: [], frameDomains: [] } } },
} as const;

export interface McpMountEvidence {
  resource: Omit<typeof resource, "text">;
  sandbox: string;
  messages: readonly object[];
}

export const tool = {
  name: "explore_telemetry",
  description: "Inspect the synthetic battery anomaly and surrounding samples.",
  inputSchema: {
    type: "object",
    properties: { vehicleId: { type: "string" } },
    required: ["vehicleId"],
  },
  _meta: { ui: { resourceUri: resource.uri } },
} as const;

export function toolResult(analysis: TelemetryAnalysis) {
  return {
    content: [{ type: "text", text: analysis.summary }],
    structuredContent: analysis,
  };
}
