import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    {
      name: "pages-domain",
      generateBundle() {
        this.emitFile({ type: "asset", fileName: "CNAME", source: readFileSync("CNAME") });
      },
    },
  ],
  publicDir: ".generated",
  build: { target: ["es2022", "safari16.4"] },
  test: { include: ["tests/**/*.test.ts"] },
});
