// Day 26: Vitest unit tests run in plain Node — no jsdom, because the
// helpers under test (Zod schemas, slot math, error shapes) are pure
// logic. The "@" alias mirrors jsconfig.json so imports resolve the
// same way they do in the app.
import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(root, "src") },
  },
  test: {
    include: ["src/**/*.test.js"],
    environment: "node",
  },
});
