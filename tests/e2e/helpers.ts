import { expect, type Page, type BrowserContext } from "@playwright/test";

/** Collect console errors and page errors; tile loading failures (no Internet in CI) are ignored. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error" && !/tile\.openstreetmap|ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text() + m.location().url)) errors.push(m.text()); });
  return errors;
}

/** Mark the session as already entered, so direct page links (#/gps) skip the landing page. */
export async function skipLanding(ctx: BrowserContext) {
  await ctx.addInitScript(() => sessionStorage.setItem("dg.entered", "1"));
}

/** From the landing page (site root), enter the control centre. */
export async function enterDashboard(page: Page) {
  await expect(page.getByTestId("landing")).toBeVisible();
  await page.getByTestId("landing").getByRole("button", { name: /centre de contrôle/i }).first().click();
  await expect(page.locator("#pageHeading")).toHaveText("Centre de contrôle");
}

export async function openPage(page: Page, id: string) {
  await page.click(`.nav button[data-page="${id}"]`);
  await expect(page.locator(`section#${id}`)).toBeVisible();
}

/** Move the emulated GPS north/east by metres. */
export async function moveTo(ctx: BrowserContext, lat: number, lon: number) {
  await ctx.setGeolocation({ latitude: lat, longitude: lon, accuracy: 5 });
}
export const north = (lat: number, m: number) => lat + m / 111_320;

export async function waitSynced(page: Page) {
  await expect(page.getByTestId("online-badge")).not.toContainText("en attente", { timeout: 20_000 });
}
