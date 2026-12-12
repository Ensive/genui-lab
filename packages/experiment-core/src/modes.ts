import { z } from "zod";
import { a2uiAdapter, jsonRenderAdapter, mcpAppAdapter, openUiAdapter } from "./declarative.js";

export const RenderModeSchema = z.enum([
  "markdown",
  "tool-ui",
  "json-render",
  "a2ui",
  "openui",
  "mcp-app",
]);

export type RenderMode = z.infer<typeof RenderModeSchema>;

export interface RenderModeDescriptor {
  id: RenderMode;
  name: string;
  description: string;
  status: "available" | "planned";
}

export const RENDER_MODES: readonly RenderModeDescriptor[] = [
  {
    id: "markdown",
    name: "Markdown",
    description: "Deterministic prose representation of the normalized domain result.",
    status: "available",
  },
  {
    id: "tool-ui",
    name: "Tool UI",
    description: "Fixed React components bound to the same normalized domain result.",
    status: "available",
  },
  ...[jsonRenderAdapter, a2uiAdapter, openUiAdapter, mcpAppAdapter].map(
    ({ id, name, description }) => ({ id, name, description, status: "available" as const }),
  ),
] as const;
