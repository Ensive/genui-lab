import { expect, test } from "@playwright/test";

for (const [name, id, signature] of [
  ["json-render", "json-render", "elements"],
  ["A2UI", "a2ui", "updateDataModel"],
  ["OpenUI", "openui", "root = Report("],
] as const) {
  test(`${name} renders measured evidence and exposes its own wire representation`, async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("radio", { name, exact: true }).check();
    await page.getByTestId("run-experiment").click();
    const result = page.getByTestId(`${id}-result`);
    await expect(result).toContainText("DEMO-001");
    await expect(result).toContainText("59.1");
    await expect(result).toContainText("10:10:00");
    await expect(result).toContainText("10:20:00");
    await expect(result.locator('[data-component-id="metric:battery-temp-max"]')).toContainText(
      "59.1",
    );
    await expect(result.locator('[data-component-id="source:telemetry-demo-001"]')).toContainText(
      "26 synthetic samples",
    );
    await page.getByRole("tab", { name: "Representation", exact: true }).click();
    await expect(page.getByTestId("inspector-representation")).toContainText(signature);
  });
}
