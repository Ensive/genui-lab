import { analyzeTelemetry } from "@genui-lab/domain";
import { describe, expect, it } from "vitest";
import { A2uiSchema, toA2ui } from "./a2ui.js";
import { JsonRenderSchema, toJsonRender } from "./json-render.js";
import { OpenUiSchema, toOpenUi } from "./openui.js";

const analysis = analyzeTelemetry({
  id: "test-001",
  vehicleId: "TEST",
  description: 'Synthetic "quotes"\nand markup <script>',
  samples: [
    {
      timestamp: "2026-03-15T10:00:00.000Z",
      batteryTemperatureC: 57,
      ambientTemperatureC: 20,
      stateOfChargePct: 80,
      chargingState: "idle",
      vehicleSpeedKph: 0,
    },
  ],
});
describe("declarative catalog boundaries", () => {
  it("rejects orphaned and cyclic json-render elements", () => {
    const payload = toJsonRender(analysis);
    expect(payload.spec.elements.overview?.props).toMatchObject({ title: analysis.title });
    const root = payload.spec.elements.root;
    if (root?.type !== "Stack") throw new Error("Missing root");
    root.children.push("root");
    expect(JsonRenderSchema.safeParse(payload).success).toBe(false);
    root.children.pop();
    delete payload.spec.elements.overview;
    expect(JsonRenderSchema.safeParse(payload).success).toBe(false);
  });
  it("rejects A2UI batches with data from another surface or an unapproved pointer", () => {
    const batch = toA2ui(analysis);
    const [, layout, data] = batch.messages;
    expect(data.updateDataModel.value.anomalies).toEqual(analysis.anomalies);
    data.updateDataModel.surfaceId = "other";
    expect(A2uiSchema.safeParse(batch).success).toBe(false);
    data.updateDataModel.surfaceId = analysis.id;
    Object.assign(layout.updateComponents.components[1], { title: { path: "/other" } });
    expect(A2uiSchema.safeParse(batch).success).toBe(false);
  });
  it.each(["metrics", "anomalies", "sources"] as const)(
    "rejects duplicate semantic IDs in A2UI %s",
    (collection) => {
      const batch = toA2ui(analysis);
      const { updateDataModel } = batch.messages[2];
      const items = updateDataModel.value[collection];
      const first = items[0];
      if (!first) throw new Error("Missing bound item");
      updateDataModel.value = { ...updateDataModel.value, [collection]: [...items, { ...first }] };
      expect(A2uiSchema.safeParse(batch).success).toBe(false);
    },
  );
  it("escapes OpenUI literals and fails closed on truncated, extra or non-catalog statements", () => {
    const { program } = toOpenUi(analysis);
    expect(program).toContain(JSON.stringify(analysis.sources[0]?.label));
    for (const broken of [
      program.slice(0, -1),
      `${program}\nx = Query("tool")`,
      program.replace("Reading(", "Unknown("),
    ]) {
      expect(OpenUiSchema.safeParse({ kind: "openui", program: broken }).success).toBe(false);
    }
    expect(toOpenUi(analysis).program).toEqual(program);
  });
});
