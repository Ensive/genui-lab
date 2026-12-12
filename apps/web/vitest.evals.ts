import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { silent: false, include: ["evals/**/*.eval.ts"], environment: "node" },
});
