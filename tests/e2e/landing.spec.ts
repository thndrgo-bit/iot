import { test, expect } from "@playwright/test";
import { watchErrors, enterDashboard } from "./helpers";

test("landing page: shown at the root, module cards, logo, Back button, direct links", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  const landing = page.getByTestId("landing");
  await expect(landing).toBeVisible();
  await expect(page.locator(".sidebar")).toHaveCount(0);
  await expect(page).toHaveTitle("DESERT GUARD 2040 | Accueil");
  await expect(landing.locator(".landing-card")).toHaveCount(13);
  await expect(page.getByTestId("card-gps")).toContainText("Explore");
  await expect(page.getByTestId("card-gps")).toContainText("LifeMap");

  // Connected equipment: four devices with live values; a device card opens its page
  const gear = page.getByTestId("connected-gear");
  for (const id of ["band", "jacket", "bag", "robot"]) await expect(gear.getByTestId("gear-" + id)).toBeVisible();
  await expect(gear.getByTestId("gear-band")).toContainText(/\d+ bpm/);
  await expect(gear.getByTestId("gear-robot")).toContainText("Charge");
  await gear.getByTestId("gear-band").hover();
  await expect(gear.locator(".gear-part.hot")).toHaveCount(1);
  await gear.getByTestId("gear-robot").click();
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

test("landing page: 'Essayer la démo' opens Explore in demo mode", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Essayer la démo" }).click();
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
