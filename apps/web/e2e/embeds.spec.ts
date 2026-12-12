import { expect, test } from "@playwright/test";

test("assistant-ui renders the tool result while the inspector retains the protocol and representation", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("radio", { name: /Tool UI/i }).check();
  await page.getByRole("checkbox", { name: /Embed assistant-ui/i }).check();
  await page.getByTestId("run-experiment").click();
  const embed = page.getByTestId("assistant-embed");
  await expect(embed).toBeVisible({ timeout: 15000 });
  await expect(embed.getByTestId("tool-ui-alert")).toContainText("59.1");
  await expect(embed.getByTestId("tool-ui-result")).toContainText("DEMO-001");
  await page.getByRole("tab", { name: "Protocol" }).click();
  await expect(page.getByTestId("inspector-protocol")).toContainText("RUN_STARTED");
  await page.getByRole("tab", { name: "Representation" }).click();
  await expect(page.getByTestId("inspector-representation")).toContainText("tool-ui");
});

test("MCP App is isolated and filters the host's analysis without mutating it", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("radio", { name: /MCP App/i }).check();
  await page.getByTestId("run-experiment").click();
  const iframe = page.getByTitle("Telemetry explorer", { exact: true });
  await expect(iframe).toHaveAttribute("sandbox", "allow-scripts");
  const explorer = iframe.contentFrame();
  await expect(explorer.getByRole("heading")).toContainText("DEMO-001");
  await expect(explorer.getByRole("caption")).toContainText("11 of 26 samples");
  await expect(explorer.getByRole("cell", { name: "59.1" })).toBeVisible();
  await explorer.getByRole("checkbox", { name: "Anomaly intervals only" }).uncheck();
  await expect(explorer.getByRole("caption")).toContainText("26 of 26 samples");
  await expect(explorer.getByRole("cell", { name: "10:00" })).toBeVisible();
  await page.getByRole("tab", { name: "Representation" }).click();
  await expect(page.getByTestId("inspector-representation")).toContainText("mcp-app");
  await expect(page.getByTestId("inspector-representation")).toContainText("59.1");
  const host = page.getByTestId("mcp-host-evidence");
  await expect(host).toContainText("ui://genui-lab/telemetry.html");
  await host.getByText("Host messages").click();
  const evidence = JSON.parse((await host.locator("pre").textContent()) ?? "");
  expect(evidence.resource.mimeType).toBe("text/html;profile=mcp-app");
  expect(evidence.sandbox).toBe("allow-scripts");
  expect(evidence.messages).toMatchObject([
    { method: "ui/initialize" },
    { result: { hostContext: { toolInfo: { tool: { name: "explore_telemetry" } } } } },
    { method: "ui/notifications/initialized" },
    { method: "ui/notifications/tool-input", params: { arguments: { vehicleId: "DEMO-001" } } },
    {
      method: "ui/notifications/tool-result",
      params: { structuredContent: { status: "critical" } },
    },
  ]);
  await page.getByRole("radio", { name: /Tool UI/i }).check();
  await page.getByTestId("run-experiment").click();
  await expect(host).toHaveCount(0);
  await expect(iframe).toHaveCount(0);
  await expect(page.getByTestId("tool-ui-alert")).toContainText("59.1");
});
