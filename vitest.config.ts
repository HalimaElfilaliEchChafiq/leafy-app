import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/core/**", "src/server/advisor/**"],
      reporter: ["text-summary", "json-summary"],
      thresholds: { lines: 85, branches: 75 },
    },
  },
});
