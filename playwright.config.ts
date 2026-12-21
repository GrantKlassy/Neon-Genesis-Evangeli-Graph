import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4192";
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    launchOptions: {
      ...(process.env["CHROMIUM_PATH"] && { executablePath: process.env["CHROMIUM_PATH"] }),
      args: ["--enable-unsafe-webgpu", "--enable-unsafe-swiftshader", "--use-angle=swiftshader",
        "--enable-features=Vulkan", "--use-vulkan=swiftshader"],
    },
  },
  webServer: { command: "npm run preview -- --host 127.0.0.1 --port 4192 --strictPort", url: baseURL },
});
