import { test, expect } from "@playwright/test";
import { moveTo, north, skipLanding } from "./helpers";

test.beforeEach(async ({ context }) => { await skipLanding(context); });

test("GPS & PathMemory AI page: recording works from the embedded Explore", async ({ page, context }) => {
  await moveTo(context, 33.42, 8.97);
  await page.goto("/#/gps");
  const gps = page.locator("section#gps");
  await gps.getByTestId("btn-start").click();
  await page.getByTestId("exp-name").fill("Depuis GPS");
  await page.getByTestId("exp-confirm").click();
  await moveTo(context, north(33.42, 60), 8.97); await page.waitForTimeout(500);
  await expect(gps.locator(".metric", { hasText: "Points enregistrés" }).locator(".metric-value")).toHaveText("2");
  // Leaving the page and coming back keeps the active expedition
  await page.click('.nav button[data-page="overview"]');
  await page.click('.nav button[data-page="gps"]');
  await expect(gps.locator(".metric", { hasText: "Points enregistrés" }).locator(".metric-value")).toHaveText("2");
  await gps.getByTestId("btn-stop").click();
  await page.getByTestId("stop-confirm").click();
  await expect(gps.getByTestId("history")).toContainText("Depuis GPS");
});
