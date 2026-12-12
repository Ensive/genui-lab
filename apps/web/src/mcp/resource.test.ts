import { createHash } from "node:crypto";
import { analyzeTelemetry } from "@genui-lab/domain";
import { TELEMETRY_DEMO_001 } from "@genui-lab/fixtures";
import { expect, test } from "vitest";
import { pagePolicy } from "../server/page-policy";
import { resource, tool, toolResult } from "./resource";
import digest from "./telemetry.sha256?raw";

test("packaged MCP resource pins its only script and carries no telemetry", () => {
  const scripts = [...resource.text.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  expect(scripts).toHaveLength(1);
  const hash =
    "sha256-" +
    createHash("sha256")
      .update(scripts[0]?.[1] ?? "")
      .digest("base64");
  expect(digest.trim()).toBe(hash);
  expect(pagePolicy).toContain(`script-src 'self' '${hash}';`);
  expect(pagePolicy).toContain("object-src 'none'");
  expect(pagePolicy).not.toContain("unsafe-eval");
  expect(resource.text).toContain(`script-src '${hash}'`);
  expect(resource.text).not.toContain(TELEMETRY_DEMO_001.vehicleId);
  expect(tool._meta.ui.resourceUri).toBe(resource.uri);
});

test("the MCP tool result transports the complete analysis as structured data", () => {
  const analysis = analyzeTelemetry(TELEMETRY_DEMO_001);
  const result = JSON.parse(JSON.stringify(toolResult(analysis)));
  expect(result.structuredContent).toEqual(analysis);
  expect(result.content).toEqual([{ type: "text", text: analysis.summary }]);
});
