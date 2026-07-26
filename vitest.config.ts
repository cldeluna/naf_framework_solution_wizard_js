import { defineConfig } from "vitest/config";

// Standalone from vite.config.ts on purpose — that config pulls in the
// Cloudflare/workerd plugin, which has nothing to do with running unit
// tests and only adds noise/complexity to the test runtime.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
