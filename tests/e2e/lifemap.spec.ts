import { test, expect } from "@playwright/test";
import { watchErrors, waitSynced, skipLanding } from "./helpers";

test.beforeEach(async ({ context }) => { await skipLanding(context); });

test("LifeMap: add offline, sync, confirm by another explorer, guards, report, filters", async ({ browser }) => {
  const opts = { permissions: ["geolocation"], geolocation: { latitude: 33.41, longitude: 8.96, accuracy: 5 } };
  const a = await browser.newContext(opts);
  await skipLanding(a);
  const pa = await a.newPage();
  const errors = watchErrors(pa);
  await pa.goto("/#/lifemap");
  await expect(pa.locator(".pill", { hasText: "GPS disponible" })).toBeVisible();
  await expect(pa.locator(".pill", { hasText: "serveur joignable" })).toBeVisible();

  // The app is ready for offline use once the service worker controls the page.
  await pa.waitForFunction(() => navigator.serviceWorker?.controller != null, null, { timeout: 30_000 });
  // Create offline
  await a.setOffline(true);
  await expect(pa.getByTestId("online-badge")).toContainText("Hors ligne");
  await pa.getByTestId("btn-add").click();
  await pa.getByTestId("res-name").fill("Puits E2E");
  await pa.getByTestId("res-use-gps").click();
  await expect(pa.getByTestId("res-lat")).toHaveValue(/33\.41/);
  await pa.getByTestId("res-save").click();
  await expect(pa.locator("#toast")).toContainText("hors ligne");
  const det = pa.getByTestId("resource-details");
  await expect(det.getByTestId("trust-status")).toHaveText("Non vérifiée");
  await expect(det).toContainText("En attente de synchronisation");
  await expect(det).toContainText("Non vérifiée — traitez toujours l'eau");
  // Self-confirmation is blocked
  await expect(det.getByTestId("btn-confirm")).toBeDisabled();
  await expect(det.getByTestId("confirm-blocked")).toContainText("propre contribution");

  // Reload while offline: the service worker serves the app and the record is still there
  await pa.reload();
  await expect(pa.locator("section#gps #gps-lifemap")).toBeVisible();
  await expect(pa.getByTestId("res-list")).toContainText("Puits E2E");

  // Back online → synced
  await a.setOffline(false);
  await waitSynced(pa);
  const list = await (await pa.request.get("/api/resources")).json();
  const created = list.resources.find((r: any) => r.name === "Puits E2E");
  expect(created.trustStatus).toBe("UNVERIFIED");

  // Second explorer confirms → COMMUNITY_CONFIRMED; second confirmation blocked
  const b = await browser.newContext(opts);
  await skipLanding(b);
  const pb = await b.newPage();
  await pb.goto("/#/lifemap");
  await expect(pb.getByTestId("res-list")).toContainText("Puits E2E", { timeout: 20_000 });
  await pb.getByTestId("res-list").getByText("Puits E2E").click();
  const detB = pb.getByTestId("resource-details");
  await detB.getByTestId("btn-confirm").click();
  await pb.getByTestId("verif-submit").click();
  await expect(detB.getByTestId("trust-status")).toHaveText("Confirmée par la communauté");
  await expect(detB.getByTestId("confirm-count")).toHaveText("1");
  await expect(detB.getByTestId("btn-confirm")).toBeDisabled();
  await expect(detB.getByTestId("confirm-blocked")).toContainText("déjà confirmé");
  await waitSynced(pb);
  expect((await (await pb.request.get(`/api/resources/${created.id}`)).json()).resource.trustStatus).toBe("COMMUNITY_CONFIRMED");

  // Report contaminated water → DISPUTED, potability flagged, existence kept separate
  await detB.getByTestId("btn-report").click();
  await pb.getByTestId("report-type").selectOption("water_contaminated");
  await pb.getByTestId("verif-submit").click();
  await expect(detB.getByTestId("trust-status")).toHaveText("Contestée");
  await expect(detB).toContainText("Contamination signalée");

  // Filters and search
  await pb.getByTestId("resource-details").getByRole("button", { name: "Fermer" }).click();
  await pb.getByTestId("filter-shelter").click();
  await expect(pb.getByTestId("res-list")).toHaveCount(0);
  await pb.getByRole("button", { name: "Toutes", exact: true }).click();
  await pb.getByTestId("search").fill("e2e");
  await expect(pb.getByTestId("res-list").locator(".res-item")).toHaveCount(1);

  // Explorer A receives B's confirmation on next sync
  await pa.reload();
  await pa.getByTestId("res-list").getByText("Puits E2E").click();
  await expect(pa.getByTestId("confirm-count")).toHaveText("1", { timeout: 40_000 });

  // Navigate → Explore target guidance
  await pa.getByTestId("btn-navigate").click();
  await expect(pa.getByTestId("target-nav")).toContainText("Puits E2E");
  expect(errors).toEqual([]);
  await a.close(); await b.close();
});

test("demo mode: labelled fictional data, simulated connection loss, never synced", async ({ page }) => {
  await page.goto("/#/lifemap");
  await page.getByRole("button", { name: "○ Activer le mode démo" }).click();
  await expect(page.locator(".demo-banner")).toContainText("Données de démonstration");
  await expect(page.locator(".pill.demo").first()).toHaveText("MODE DÉMO");
  // 10 fictional resources, each labelled DÉMO (real resources from other tests are shown too)
  await expect(page.getByTestId("res-list").locator(".res-item", { hasText: "DÉMO" })).toHaveCount(10);
  await expect(page.getByTestId("res-list")).toContainText("Signalée dangereuse");
  await expect(page.getByTestId("res-list")).toContainText("Vérifiée");
  await expect(page.getByTestId("res-list")).toContainText("Expirée");
  await page.getByRole("button", { name: "Simuler perte de connexion" }).click();
  await expect(page.getByTestId("online-badge")).toContainText("Hors ligne");
  await page.getByRole("button", { name: "Rétablir la connexion" }).click();
  await expect(page.getByTestId("online-badge")).toContainText("Système en ligne");
  const all = await (await page.request.get("/api/resources")).json();
  expect(all.resources.some((r: any) => r.id.startsWith("demo-"))).toBe(false);
  await page.getByRole("button", { name: "◉ Quitter le mode démo" }).click();
  await expect(page.locator(".demo-banner")).toHaveCount(0);
});
