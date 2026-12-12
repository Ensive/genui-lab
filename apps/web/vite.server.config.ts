import { defineConfig } from "vite";

export default defineConfig({
  ssr: { noExternal: true },
  build: {
    ssr: "src/server/index.ts",
    target: "node22",
    emptyOutDir: false,
    rolldownOptions: { output: { entryFileNames: "server.mjs", codeSplitting: false } },
  },
});
