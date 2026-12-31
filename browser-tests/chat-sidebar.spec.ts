import { expect, test, type Page } from "@playwright/test";

async function expectDesktopLayout(page: Page, sidebarWidth: number) {
  await expect.poll(async () => {
    const sidebar = await page.locator("#chat-sidebar").boundingBox();
    const header = await page.locator(".chat-header").boundingBox();
    const stage = await page.getByRole("region", { name: "Chat workspace" }).boundingBox();
    if (!sidebar || !header || !stage) return null;
    return [sidebar.width, header.x, stage.x].map(Math.round);
  }).toEqual([sidebarWidth, sidebarWidth, sidebarWidth]);

  const viewportWidth = page.viewportSize()!.width;
  const composer = await page.locator(".chat-composer").boundingBox();
  expect(composer!.x).toBeGreaterThanOrEqual(sidebarWidth);
  expect(composer!.x + composer!.width).toBeLessThanOrEqual(viewportWidth);
  const headerOverflow = await page.locator(".chat-header").evaluate(
    (header) => header.scrollWidth > header.clientWidth,
  );
  expect(headerOverflow).toBe(false);
}

for (const width of [768, 1085, 1440]) {
  test(`desktop rail and workspace align at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/chat");
    const open = page.getByRole("button", { name: "Open sidebar", exact: true });
    await expect(open).toHaveAttribute("aria-expanded", "false");
    await expectDesktopLayout(page, 64);

    await open.click();
    const collapse = page.getByRole("button", { name: "Collapse sidebar" });
    await expect(collapse).toHaveAttribute("aria-expanded", "true");
    await expectDesktopLayout(page, 300);

    await collapse.click();
    await expect(open).toBeVisible();
    await expectDesktopLayout(page, 64);
  });
}

test("desktop rail search expands the sidebar and opens the search field", async ({ page }) => {
  await page.setViewportSize({ width: 1085, height: 820 });
  await page.goto("/chat");
  await page.getByRole("button", { name: "Search chats", exact: true }).click();
  await expect(page.getByPlaceholder("Type a chat title...")).toBeVisible();
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
  await expectDesktopLayout(page, 300);
});

test("compact desktop header keeps sign-in accessible with the sidebar expanded", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 820 });
  await page.goto("/chat");
  await page.getByRole("button", { name: "Open sidebar", exact: true }).click();
  await expectDesktopLayout(page, 300);
  await page.getByRole("button", { name: "Open login options" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close sign-in dialog" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("mobile drawer closes on resize without changing desktop preference", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/chat");
  const menu = page.getByRole("button", { name: "Open chats menu" });
  const sidebar = page.locator("#chat-sidebar");
  await expect(sidebar).not.toBeVisible();
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { name: "Close menu" })).toBeVisible();
  expect((await page.locator(".chat-stage").boundingBox())!.x).toBe(0);

  await page.setViewportSize({ width: 1085, height: 820 });
  const open = page.getByRole("button", { name: "Open sidebar", exact: true });
  await expect(open).toBeVisible();
  await expectDesktopLayout(page, 64);
  await open.click();
  await expectDesktopLayout(page, 300);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(sidebar).not.toBeVisible();
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(sidebar).not.toBeVisible();

  await page.setViewportSize({ width: 1085, height: 820 });
  await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
  await expectDesktopLayout(page, 300);
});
