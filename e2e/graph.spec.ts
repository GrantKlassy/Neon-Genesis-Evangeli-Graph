import { test, expect, type Page } from "@playwright/test";

const pivot = (page: Page) => page.locator('[data-id="char_shinji"]');

async function expectCentered(page: Page) {
  const { width, height } = page.viewportSize()!;
  await expect.poll(async () => {
    const box = (await pivot(page).boundingBox())!;
    return Math.hypot(box.x + (box.width - width) / 2, box.y + (box.height - height) / 2);
  }).toBeLessThan(0.1);
}

test("explore the graph and character timelines without changing the camera", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("./");
  await expect(page.locator("canvas")).toHaveAttribute("data-backend", "webgpu");
  await expect(page.locator(".point")).toHaveCount(90);
  await expect(page.locator("header, footer, .legend")).toHaveCount(0);
  const shinji = pivot(page);
  await expect(shinji).toBeVisible();
  await expectCentered(page);
  const detail = page.getByRole("complementary");
  await shinji.click();
  await expect(detail.getByRole("heading", { name: "Shinji Ikari" })).toBeVisible();
  await expect(detail).toContainText("Third Child");
  await expect(detail).toContainText("26 TV episodes");
  await expect(detail.getByRole("list", { name: "Timeline" })).toContainText("Introduced");
  await expect(detail.getByRole("link")).toHaveAttribute("href", "https://wiki.evageeks.org/Shinji_Ikari");
  await expect(detail.locator(".connections button")).toHaveCount(17);
  await detail.getByRole("button", { name: /Unit-01/ }).click();
  await expect(detail.locator("h2")).toHaveText("Unit-01");
  await expect(detail.getByRole("list")).toHaveCount(0);
  await expectCentered(page);
  await page.keyboard.press("Escape");
  await expect(detail).toBeHidden();
  await page.keyboard.press("/");
  await page.keyboard.type("first child");
  await page.keyboard.press("Enter");
  await expect(detail.locator("h2")).toHaveText("Rei Ayanami");
  await expect(detail.getByRole("listitem").filter({ hasText: "Rei II dies" })).toContainText("Ep. 23");
  await expect(detail.getByRole("listitem").last()).toContainText("EoE 26′");
  await page.setViewportSize({ width: 913, height: 641 });
  await expectCentered(page);
  await page.getByRole("button", { name: "Close details" }).click();
  await expect(detail).toBeHidden();
  expect(errors).toEqual([]);
});

test("orbit around Shinji, ignore pan and accumulate small trackpad inputs", async ({ page }) => {
  await page.goto("./?backend=webgl2");
  await expect(page.locator("canvas")).toHaveAttribute("data-backend", "webgl2");
  const point = page.locator('[data-id="char_asuka"]');
  await expect(point).toBeVisible();
  const x = async () => (await point.boundingBox())!.x;
  const initial = await x();
  const diameter = async () => (await pivot(page).boundingBox())!.width;
  const size = await diameter();
  await page.mouse.move(110, 170);
  await page.mouse.down();
  await page.mouse.move(330, 250, { steps: 8 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs(await x() - initial)).toBeGreaterThan(10);
  await expectCentered(page);
  await expect(page.locator("aside")).toBeHidden();
  await page.mouse.down({ button: "right" });
  await page.mouse.move(130, 120, { steps: 6 });
  await page.mouse.up({ button: "right" });
  await expectCentered(page);

  await page.locator(".stage").evaluate(stage => {
    for (let i = 0; i < 6; i++) {
      stage.dispatchEvent(new WheelEvent("wheel", { ctrlKey: true, deltaY: -3, cancelable: true }));
    }
  });
  await expect.poll(diameter).toBeGreaterThan(size * 1.15);
  await page.mouse.wheel(0, 100);
  await expect.poll(diameter).toBeLessThan(size * 0.95);
  await expectCentered(page);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(diameter).toBeGreaterThan(size);
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect.poll(async () => Math.abs(await x() - initial)).toBeLessThan(2);
  await expectCentered(page);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("tap a node, search and pinch on a touch screen", async ({ page }) => {
    await page.goto("./?backend=webgl2");
    const point = pivot(page);
    await point.tap();
    await expect(page.locator("aside h2")).toHaveText("Shinji Ikari");
    await expectCentered(page);
    await page.getByRole("button", { name: "Close details" }).tap();
    const search = page.getByRole("combobox");
    await search.tap();
    await search.fill("Misato");
    await page.getByRole("option", { name: /Misato/ }).tap();
    await expect(page.locator("aside h2")).toHaveText("Misato Katsuragi");
    await expect(page.getByRole("listitem").filter({ hasText: "Dies" })).toContainText("EoE 25′");
    await expectCentered(page);
    const size = (await point.boundingBox())!.width;
    const session = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove", left: number, right: number) =>
      session.send("Input.dispatchTouchEvent", {
        type, touchPoints: [{ x: left, y: 220, id: 1 }, { x: right, y: 220, id: 2 }],
      });
    await touch("touchStart", 90, 180);
    await touch("touchMove", 100, 260);
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => (await point.boundingBox())!.width).toBeGreaterThan(size * 1.15);
    await expectCentered(page);
  });
});
