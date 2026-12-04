import { test, expect } from "@playwright/test";
import { watchErrors, openPage, enterDashboard, skipLanding } from "./helpers";

const PAGES = ["overview", "health", "bag", "gps", "ai", "alerts", "twin", "ar", "hydration", "clothing", "rescue", "weather", "companion"];

test("every nav entry opens its page, legacy buttons still work, no console errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await enterDashboard(page);
  for (const id of PAGES) await openPage(page, id);

  // Legacy behaviour preserved
  await openPage(page, "overview");
  await page.click("#heatBtn");
  await expect(page.locator("#toast")).toContainText("température critique");
  await expect(page.locator("#safety")).toContainText("Vigilance requise");
  // GPS & PathMemory AI now hosts Explore with LifeMap stacked below
  await openPage(page, "gps");
  await expect(page.locator("#pageHeading")).toHaveText("GPS & PathMemory AI");
  await expect(page.locator("#gps-explore")).toContainText("Explore");
  await expect(page.locator("#gps #gps-lifemap")).toContainText("LifeMap");
  await expect(page.locator("section#gps").getByTestId("btn-start")).toBeVisible();
  await expect(page.locator("section#gps").getByTestId("btn-add")).toBeVisible();
  await expect(page.locator("section#gps .dg-map")).toHaveCount(2);
  // No separate menu entries: Explore and LifeMap only live in GPS & PathMemory AI
  await expect(page.locator('.nav button[data-page="explore"], .nav button[data-page="lifemap"]')).toHaveCount(0);
  await openPage(page, "companion");
  await page.click("#robotToggle");
  await expect(page.locator("#robotBadge")).toContainText("En mission");
  await openPage(page, "alerts");
  await expect(page.locator("#alertTable tr").first()).toContainText("Température critique");

  // Reload keeps the current page (hash routing)
  await openPage(page, "gps");
  await page.reload();
  await expect(page.locator("section#gps")).toBeVisible();
  // Old #/lifemap links open GPS & PathMemory AI scrolled to its LifeMap section
  await page.goto("/#/lifemap");
  await expect(page.locator(".nav button.active")).toHaveAttribute("data-page", "gps");
  await expect(page.locator("#gps-lifemap")).toBeInViewport();
  expect(errors).toEqual([]);
});

test("no visible button lacks an action", async ({ page }) => {
  await page.goto("/");
  const deadOnLanding = await page.locator(".landing button:visible").evaluateAll(btns => btns.filter(b => {
    const k = Object.keys(b).find(k => k.startsWith("__reactProps"));
    return !(k && (b as any)[k].onClick);
  }).map(b => (b.textContent || "").trim()));
  expect(deadOnLanding, "landing").toEqual([]);
  await enterDashboard(page);
  for (const id of PAGES) {
    await openPage(page, id);
    const dead = await page.locator("main button:visible").evaluateAll(btns => btns.filter(b => {
      const anyB = b as any;
      const reactProps = Object.keys(anyB).find(k => k.startsWith("__reactProps"));
      const props = reactProps ? anyB[reactProps] : {};
      return !props.onClick && (b as HTMLButtonElement).type !== "submit" && !b.closest("form");
    }).map(b => (b.textContent || "").trim()));
    expect(dead, "page " + id).toEqual([]);
  }
});

test("mobile layout (390 px) renders the new modules", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["geolocation"], geolocation: { latitude: 33.4, longitude: 8.95, accuracy: 5 } });
  await skipLanding(ctx);
  const page = await ctx.newPage();
  await page.goto("/#/explore");
  await expect(page.getByTestId("btn-start")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.goto("/#/lifemap");
  await expect(page.getByTestId("btn-add")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await ctx.close();
});
