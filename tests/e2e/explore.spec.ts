import { test, expect } from "@playwright/test";
import { watchErrors, moveTo, north, waitSynced, skipLanding } from "./helpers";

test.beforeEach(async ({ context }) => { await skipLanding(context); });

test("expedition: start, record, pause, resume, reload, return, stop, history, export", async ({ page, context }) => {
  const errors = watchErrors(page);
  const lat0 = 33.4, lon = 8.95;
  await moveTo(context, lat0, lon);
  await page.goto("/#/explore");
  await expect(page.locator(".pill", { hasText: "GPS disponible" })).toBeVisible();

  // START
  await page.getByTestId("btn-start").click();
  await page.getByTestId("exp-name").fill("Test Erg");
  await page.getByTestId("exp-confirm").click();
  await expect(page.locator("#toast")).toContainText("point de départ enregistré");
  await expect(page.getByTestId("btn-pause")).toBeEnabled();

  // Walk north 4 × 60 m
  for (let i = 1; i <= 4; i++) { await moveTo(context, north(lat0, i * 60), lon); await page.waitForTimeout(400); }
  await expect(page.locator(".metric", { hasText: "Points enregistrés" }).locator(".metric-value")).toHaveText("5");

  // PAUSE: movement not recorded
  await page.getByTestId("btn-pause").click();
  await moveTo(context, north(lat0, 400), lon); await page.waitForTimeout(500);
  await expect(page.locator(".metric", { hasText: "Points enregistrés" }).locator(".metric-value")).toHaveText("5");

  // RESUME, back to the route, reload keeps the active expedition
  await page.getByTestId("btn-resume").click();
  await moveTo(context, north(lat0, 300), lon); await page.waitForTimeout(500);
  await expect(page.locator(".metric", { hasText: "Points enregistrés" }).locator(".metric-value")).toHaveText("6");
  await page.reload();
  await expect(page.getByTestId("btn-pause")).toBeEnabled();
  await expect(page.locator(".metric", { hasText: "Points enregistrés" }).locator(".metric-value")).toHaveText("6");

  // RETURN → TrailBack reverses the route
  await page.getByTestId("btn-return").click();
  const tb = page.getByTestId("trailback");
  await expect(tb).toBeVisible();
  await expect(tb).toContainText("aide à la navigation, pas une garantie");
  await expect(tb).toContainText("Orientation inconnue"); // no heading sensor → no fake arrow
  const firstIdx = await page.getByTestId("waypoint-idx").textContent();
  await expect(page.getByTestId("dist-remaining")).toContainText("m");

  // Walk back: the next waypoint advances, the remaining distance drops
  await moveTo(context, north(lat0, 180), lon); await page.waitForTimeout(500);
  await expect(page.getByTestId("waypoint-idx")).not.toHaveText(firstIdx!);
  await moveTo(context, north(lat0, 2), lon); await page.waitForTimeout(500);
  await expect(tb).toContainText("Point de départ atteint");
  await page.getByTestId("exit-trailback").click();

  // STOP
  await page.getByTestId("btn-stop").click();
  await page.getByTestId("stop-confirm").click();
  await expect(page.getByTestId("btn-start")).toBeEnabled();

  // History + reopen + GPX export
  const row = page.getByTestId("history").locator("tr", { hasText: "Test Erg" });
  await expect(row).toContainText("Terminée");
  await row.getByRole("button", { name: "Voir" }).click();
  await expect(page.locator(".map-label", { hasText: "CONSULTATION" })).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), row.getByRole("button", { name: "GPX" }).click()]);
  expect(dl.suggestedFilename()).toMatch(/\.gpx$/);

  // Synced to the server
  await waitSynced(page);
  await expect(row).toContainText("Synchronisée");
  const res = await page.request.get("/api/expeditions");
  const { expeditions } = await res.json();
  const e = expeditions.find((x: any) => x.name === "Test Erg");
  expect(e.status).toBe("completed");
  const pts = await (await page.request.get(`/api/expeditions/${e.id}/points`)).json();
  expect(pts.points.length).toBeGreaterThanOrEqual(8);
  expect(errors).toEqual([]);
});

test("route recorded fully offline is kept locally, then synced when the network returns", async ({ page, context }) => {
  const lat0 = 33.45, lon = 8.9;
  await moveTo(context, lat0, lon);
  await page.goto("/#/explore");
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, { timeout: 30_000 });
  await context.setOffline(true);
  await page.reload(); // app shell from the service worker
  await expect(page.getByTestId("online-badge")).toContainText("Hors ligne");
  await expect(page.locator(".pill", { hasText: "GPS disponible" })).toBeVisible(); // GPS ≠ Internet
  await page.getByTestId("btn-start").click();
  await page.getByTestId("exp-name").fill("Hors ligne");
  await page.getByTestId("exp-confirm").click();
  for (let i = 1; i <= 3; i++) { await moveTo(context, north(lat0, i * 40), lon); await page.waitForTimeout(400); }
  await page.getByTestId("btn-stop").click();
  await page.getByTestId("stop-confirm").click();
  const row = page.getByTestId("history").locator("tr", { hasText: "Hors ligne" });
  await expect(row).toContainText("En attente");
  await expect(page.getByTestId("online-badge")).toContainText("en attente");
  await context.setOffline(false);
  await waitSynced(page);
  await expect(row).toContainText("Synchronisée");
  const { expeditions } = await (await page.request.get("/api/expeditions")).json();
  const e = expeditions.find((x: any) => x.name === "Hors ligne");
  expect((await (await page.request.get(`/api/expeditions/${e.id}/points`)).json()).points).toHaveLength(4);
});
