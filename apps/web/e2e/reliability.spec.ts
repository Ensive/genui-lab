import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("routes locally, preserves the task and reports ambiguous intent", async ({ page }) => {
  await page.goto("/");
  for (const strategy of ["rules", "classifier"]) {
    await page.getByRole("combobox", { name: "Routing", exact: true }).selectOption(strategy);
    await page.getByLabel("Presentation intent", { exact: false }).fill("Chart the battery trend");
    await page.getByTestId("run-experiment").click();
    await expect(page.getByTestId("tool-ui-result")).toBeVisible();
    await expect(page.getByTestId("route-decision")).toContainText(`${strategy} → tool-ui`);
    await page.getByLabel("Presentation intent", { exact: false }).fill("?");
    await page.getByTestId("run-experiment").click();
    await expect(page.getByTestId("route-decision")).toContainText("Ambiguous");
    await expect(page.getByTestId("markdown-result")).toContainText("59.1");
  }
});

test("supports keyboard selection and inspection with an accessible Tool UI", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "Markdown", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Tool UI", exact: true })).toBeChecked();
  await page.getByTestId("run-experiment").press("Enter");
  await expect(page.getByTestId("tool-ui-result")).toBeVisible();
  await page.getByRole("tab", { name: "Run", exact: true }).press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Domain result" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("inspector-representation")).toContainText("tool-ui");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel")).toBeFocused();
  expect(await page.getByRole("tabpanel").evaluate((e) => e.clientHeight < e.scrollHeight)).toBe(
    true,
  );
  for (const theme of ["light", "dark"]) {
    const toggle = page.getByRole("button", { name: `Switch to ${theme} theme` });
    if (await toggle.count()) await toggle.click();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]),
    ).toEqual([]);
  }
});

for (const width of [390, 1280]) {
  test(`all modes stay within a ${width}px viewport and preserve analysis`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const radios = page.getByRole("radio");
    await expect(radios).toHaveCount(6);
    let baseline: string | null = null;
    for (const option of await radios.all()) {
      await option.check();
      await page.getByTestId("run-experiment").click();
      await page.getByRole("tab", { name: "Domain result" }).click();
      const analysis = await page.getByTestId("inspector-domain").textContent();
      baseline ??= analysis;
      expect(analysis).toEqual(baseline);
      await page.getByRole("tab", { name: "Timing" }).click();
      await expect(page.getByTestId("inspector-metrics")).toBeVisible();
      await expect(page.getByTestId("inspector-metrics")).not.toContainText("not measured");
      await expect(page.getByRole("alert")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
    expect(errors).toEqual([]);
  });
}

test("opt-in real model emits AG-UI text while the measured domain stays inspectable", async ({
  page,
}) => {
  test.skip(process.env.GENUI_LIVE !== "1", "Explicit live flag required");
  test.setTimeout(90000);
  await page.goto("/");
  await expect(page.locator("option[value=live]:enabled")).toHaveCount(1, { timeout: 10000 });
  await page.getByRole("combobox", { name: "AG-UI source" }).selectOption("live");
  await expect(page.getByTestId("agent-live")).toBeVisible();
  await page.getByTestId("run-experiment").click();
  await page.getByRole("tab", { name: "Protocol" }).click();
  const events = page.getByTestId("inspector-protocol");
  await expect(events).toContainText("TEXT_MESSAGE_CONTENT", { timeout: 60000 });
  await expect(events).toContainText("RUN_FINISHED", { timeout: 60000 });
  await expect(page.getByTestId("live-commentary")).not.toContainText("Waiting for");
  await expect(events).not.toContainText("RUN_ERROR");
  await page.getByRole("tab", { name: "Timing" }).click();
  await expect(page.getByTestId("inspector-metrics")).toContainText(/ttftMs\s*\d/);
  await expect(page.getByTestId("markdown-result")).toContainText("59.1");
  await expect(page.getByTestId("ag-ui-interrupt")).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("theme persists across reload and falls back when browser storage is blocked", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage unavailable", "SecurityError");
      },
    }),
  );
  await page.reload();
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByTestId("run-experiment").click();
  await expect(page.getByTestId("markdown-result")).toBeVisible();
});

test("release service keeps the server private and accepts only its fixed task", async ({
  request,
}) => {
  test.skip(!process.env.GENUI_BASE_URL, "Requires the bundled HTTP service");
  const pin = readFileSync("src/mcp/telemetry.sha256", "utf8").trim();
  for (const path of ["/", "/index.html"]) {
    const home = await request.get(path);
    expect(home.status()).toBe(200);
    const policies = home
      .headersArray()
      .filter((h) => h.name.toLowerCase() === "content-security-policy");
    expect(policies).toHaveLength(1);
    expect(policies[0]?.value).toContain(`script-src 'self' '${pin}';`);
  }
  const health = await request.get("/healthz");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: "ok" });
  const config = await (await request.get("/api/config")).json();
  expect(Object.keys(config).sort()).toEqual(["liveAvailable", "model"]);
  expect(typeof config.liveAvailable).toBe("boolean");
  for (const path of ["/server.mjs", "/.env", "/assets/missing.js"]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  const override = await request.post("/api/agent", {
    data: { threadId: "check", runId: "check", messages: [], prompt: "Override task" },
  });
  expect(override.status()).toBe(config.liveAvailable ? 400 : 503);
  if (config.liveAvailable) {
    const foreign = await request.post("/api/agent", {
      headers: { "Sec-Fetch-Site": "cross-site" },
      data: {},
    });
    expect(foreign.status()).toBe(403);
  }
});

test("live cancellation retains the analysis and allows fixture recovery", async ({ page }) => {
  test.skip(process.env.GENUI_LIVE !== "1", "Explicit live flag required");
  await page.goto("/");
  const source = page.getByRole("combobox", { name: "AG-UI source" });
  await expect(page.locator("option[value=live]:enabled")).toHaveCount(1, { timeout: 10000 });
  await source.selectOption("live");
  await expect(page.getByTestId("agent-live")).toBeVisible();
  await page.getByTestId("run-experiment").click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alert")).toContainText("cancelled");
  await expect(page.getByTestId("markdown-result")).toContainText("59.1");
  await source.selectOption("fixture");
  await page.getByTestId("run-experiment").click();
  await expect(page.getByTestId("ag-ui-interrupt")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("failed commentary retains measured usage and labels partial text", async ({ page }) => {
  // Exercise browser error handling without deliberately failing a real inference.
  await page.route("**/api/config", (route) =>
    route.fulfill({ json: { liveAvailable: true, model: "test" } }),
  );
  await page.route("**/api/agent", async (route) => {
    const { threadId, runId } = route.request().postDataJSON();
    const messageId = "summary-test";
    const events = [
      { type: "RUN_STARTED", threadId, runId, protocolVersion: "1.0" },
      { type: "TEXT_MESSAGE_START", messageId, role: "assistant" },
      { type: "TEXT_MESSAGE_CONTENT", messageId, delta: "Partial sentence" },
      {
        type: "RUN_ERROR",
        message: "Incomplete",
        metadata: {
          "genui-lab": {
            inputTokens: 29,
            outputTokens: 9,
            cost: null,
            ttftMs: 42,
          },
        },
      },
    ];
    await route.fulfill({
      contentType: "text/event-stream",
      body: events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""),
    });
  });
  await page.goto("/");
  await expect(page.locator("option[value=live]:enabled")).toHaveCount(1);
  await page.getByRole("combobox", { name: "AG-UI source" }).selectOption("live");
  await page.getByTestId("run-experiment").click();
  await expect(page.getByRole("alert")).toContainText("incomplete");
  await expect(page.getByRole("heading", { name: "Incomplete model commentary" })).toBeVisible();
  await expect(page.getByTestId("live-commentary")).toContainText("Partial sentence");
  await expect(page.getByTestId("markdown-result")).toContainText("59.1");
  await page.getByRole("tab", { name: "Timing" }).click();
  const metrics = page.getByTestId("inspector-metrics");
  for (const [field, expected] of [
    ["inputTokens", "29"],
    ["outputTokens", "9"],
    ["costUsd", "null"],
    ["ttftMs", "42"],
  ] as const) {
    await expect(metrics.getByText(field, { exact: true }).locator("+ dd")).toHaveText(expected);
  }
});
