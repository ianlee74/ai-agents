import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["node_modules/**"],
    // CI runners are several times slower than a dev machine.
    testTimeout: 60_000,
  },
});
