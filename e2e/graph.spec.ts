import { test, expect } from "@playwright/test";

test("explore the 3D graph, follow links and find a node by alias", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("./");
  await expect(page.locator("canvas")).toHaveAttribute("data-backend", "webgpu");
  const points = page.locator(".point");
  await expect(points).toHaveCount(90);
  const shinji = page.locator('[data-id="char_shinji"]');
  await expect(shinji).toBeVisible();
  const detail = page.getByRole("complementary");
  await shinji.click();
  await expect(detail.getByRole("heading", { name: "Shinji Ikari" })).toBeVisible();
  await expect(detail).toContainText("Third Child");
  await expect(detail.getByRole("link")).toHaveAttribute("href", "https://wiki.evageeks.org/Shinji_Ikari");
  await expect(detail.locator(".connections button")).toHaveCount(17);
  await detail.getByRole("button", { name: /Unit-01/ }).click();
  await expect(detail.locator("h2")).toHaveText("Unit-01");
  await page.keyboard.press("Escape");
  await expect(detail).toBeHidden();
  await page.keyboard.press("/");
  await page.keyboard.type("first child");
  await page.keyboard.press("Enter");
  await expect(detail.locator("h2")).toHaveText("Rei Ayanami");
  await page.getByRole("button", { name: "Close details" }).click();
  await expect(detail).toBeHidden();
  const angels = page.getByRole("button", { name: "Angel", exact: true });
  await angels.click();
  await expect(angels).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect(angels).toHaveAttribute("aria-pressed", "false");
  expect(errors).toEqual([]);
});

test("drag to orbit, zoom and restore the initial view", async ({ page }) => {
  await page.goto("./?backend=webgl2");
  await expect(page.locator("canvas")).toHaveAttribute("data-backend", "webgl2");
  const point = page.locator('[data-id="char_shinji"]');
  await expect(point).toBeVisible();
  const x = async () => (await point.boundingBox())!.x;
  const initial = await x();
  await page.mouse.move(110, 170);
  await page.mouse.down();
  await page.mouse.move(330, 250, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs(await x() - initial)).toBeGreaterThan(10);
  await expect(page.locator("aside")).toBeHidden();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(async () => (await point.boundingBox())!.width).toBeGreaterThan(42);
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect.poll(async () => Math.abs(await x() - initial)).toBeLessThan(2);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("tap a node and search on a touch screen", async ({ page }) => {
    await page.goto("./?backend=webgl2");
    const point = page.locator('[data-id="char_shinji"]');
    await point.tap();
    await expect(page.locator("aside h2")).toHaveText("Shinji Ikari");
    await expect.poll(async () => (await point.boundingBox())!.y).toBeLessThan(350);
    await page.getByRole("button", { name: "Close details" }).tap();
    const search = page.getByRole("combobox");
    await search.tap();
    await search.fill("Misato");
    await page.getByRole("option", { name: /Misato/ }).tap();
    await expect(page.locator("aside h2")).toHaveText("Misato Katsuragi");
  });
});
