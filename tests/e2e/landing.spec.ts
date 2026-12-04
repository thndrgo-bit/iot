import { test, expect } from "@playwright/test";
import { watchErrors, enterDashboard } from "./helpers";

test("landing page: shown at the root, module cards, logo, Back button, direct links", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  const landing = page.getByTestId("landing");
  await expect(landing).toBeVisible();
  await expect(page.locator(".sidebar")).toHaveCount(0);
  await expect(page).toHaveTitle("DESERT GUARD 2040 | Accueil");
  await expect(landing.locator(".hud-module")).toHaveCount(13);
  await expect(page.getByTestId("connected-gear")).toBeVisible();

  // HUD: five connected devices with live values; hovering lights the device, clicking opens its page
  for (const id of ["glasses", "jacket", "band", "bag", "robot"]) await expect(page.getByTestId("gear-" + id)).toBeVisible();
  await expect(page.getByTestId("gear-band")).toContainText(/\d+ bpm/);
  await expect(page.getByTestId("gear-robot")).toContainText("Charge");
  await page.getByTestId("gear-glasses").hover();
  await expect(page.locator(".hud-part.hot")).toHaveCount(1);
  await page.getByTestId("gear-glasses").click();
  await expect(page.locator("#pageHeading")).toHaveText("Vision AR");
  await page.goBack();
  await page.getByTestId("gear-robot").click();
  await expect(page.locator("#pageHeading")).toHaveText("Desert Companion");
  await page.goBack();
  await expect(landing).toBeVisible();

  // A module card opens its page
  await page.getByTestId("card-bag").click();
  await expect(page.locator("#pageHeading")).toHaveText("SmartBag");
  await expect(page.locator(".nav button.active")).toHaveAttribute("data-page", "bag");

  // Browser Back returns to the landing page
  await page.goBack();
  await expect(landing).toBeVisible();

  // Enter, then the sidebar logo goes back home
  await enterDashboard(page);
  await page.getByTestId("brand-home").click();
  await expect(landing).toBeVisible();
  await expect(page).toHaveURL(/#\/$/);

  // A direct page link skips the landing page, and so does a reload inside the dashboard
  await page.goto("/#/gps");
  await expect(page.locator("#pageHeading")).toHaveText("GPS & PathMemory AI");
  await page.reload();
  await expect(page.locator("#pageHeading")).toHaveText("GPS & PathMemory AI");
  expect(errors).toEqual([]);
});

test("landing page greets a new session even when the address remembers a page", async ({ page }) => {
  await page.goto("/#/gps");
  await expect(page.getByTestId("landing")).toBeVisible();
  // "Entrer" continues to the remembered page
  await page.getByTestId("landing").getByRole("button", { name: /centre de contrôle/i }).first().click();
  await expect(page.locator("#pageHeading")).toHaveText("GPS & PathMemory AI");
  // Reloading inside the same session stays on the dashboard page
  await page.reload();
  await expect(page.locator("#pageHeading")).toHaveText("GPS & PathMemory AI");
  // The sidebar "Accueil" entry returns to the landing page
  await page.getByTestId("nav-home").click();
  await expect(page.getByTestId("landing")).toBeVisible();
  await expect(page).toHaveURL(/#\/$/);
});

test("landing page: 'Mode démo' opens Explore in demo mode", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mode démo" }).click();
  await expect(page.locator("#pageHeading")).toHaveText("GPS & PathMemory AI");
  await expect(page.locator(".demo-banner")).toContainText("Données de démonstration");
  await expect(page.locator("#gps-explore")).toBeInViewport();
  await page.getByRole("button", { name: "◉ Quitter le mode démo" }).click();
  await expect(page.locator(".demo-banner")).toHaveCount(0);
});

test("landing page: mobile (390 px) has no horizontal overflow", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.getByTestId("landing")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await ctx.close();
});
