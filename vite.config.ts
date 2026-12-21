import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./",
  plugins: [react()],
  publicDir: ".generated",
  build: { target: ["es2022", "safari16.4"] },
  test: { include: ["tests/**/*.test.ts"] },
});
