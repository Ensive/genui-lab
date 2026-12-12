import { TelemetryAnalysisSchema } from "@genui-lab/domain";
import { z } from "zod";
import { A2uiSchema, toA2ui } from "./a2ui.js";
import { JsonRenderSchema, toJsonRender } from "./json-render.js";
import { OpenUiSchema, toOpenUi } from "./openui.js";
import type { RepresentationAdapter } from "./types.js";

export const DeclarativeSchema = z.discriminatedUnion("kind", [
  JsonRenderSchema,
  A2uiSchema,
  OpenUiSchema,
]);
export type DeclarativeRepresentation = z.infer<typeof DeclarativeSchema>;

export const jsonRenderAdapter: RepresentationAdapter<ReturnType<typeof toJsonRender>> = {
  id: "json-render",
  name: "json-render",
  description: "Generated catalog layout with keyed elements.",
  createRepresentation: toJsonRender,
};
export const a2uiAdapter: RepresentationAdapter<ReturnType<typeof toA2ui>> = {
  id: "a2ui",
  name: "A2UI",
  description: "Surface messages with separate data bindings.",
  createRepresentation: toA2ui,
};
export const openUiAdapter: RepresentationAdapter<ReturnType<typeof toOpenUi>> = {
  id: "openui",
  name: "OpenUI",
  description: "Compact OpenUI Lang report with named references.",
  createRepresentation: toOpenUi,
};
export const mcpAppAdapter: RepresentationAdapter = {
  id: "mcp-app",
  name: "MCP App",
  description: "Interactive telemetry explorer in a sandbox.",
  createRepresentation: (analysis) => ({
    kind: "mcp-app",
    analysis: TelemetryAnalysisSchema.parse(analysis),
  }),
};
