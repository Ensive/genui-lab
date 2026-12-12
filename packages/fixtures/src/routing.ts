// Labeled holdout prompts for Telemetry 001. No model-specific training code here.
export const routingScenarios = [
  ["Write a brief account of the anomaly", "markdown"],
  ["Explain the findings in plain words", "markdown"],
  ["Plot battery vs ambient readings", "tool-ui"],
  ["Show the temperature trend", "tool-ui"],
  ["Inspect the generated component tree", "json-render"],
  ["Display the nested JSON layout", "json-render"],
  ["Send A2UI updates", "a2ui"],
  ["Display the surface update sequence", "a2ui"],
  ["Use the compact streaming language", "openui"],
  ["Show OpenUI syntax", "openui"],
  ["Explore the samples in a sandbox", "mcp-app"],
  ["Open the interactive workspace", "mcp-app"],
] as const;
