import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./app/App";
import "./styles/desertguard.css";
import "./styles/modules.css";
import "./styles/landing.css";
import { startSimulation } from "./legacy/sim";
import { startConnectivity } from "./shared/connectivity";
import { startSync } from "./shared/sync";
import { startRecorder } from "./explore/expeditionService";
import { restoreTrailBack } from "./explore/exploreStore";
import { requestPersistentStorage } from "./shared/db";
import { demoStore, setDemo } from "./shared/demo";

startSimulation();            // legacy dashboards (simulated sensors)
startConnectivity();
startSync();
startRecorder();              // resumes an active expedition after a reload
void restoreTrailBack();
void requestPersistentStorage();
if (demoStore.state.on) void setDemo(true);
// GPS starts when Explore/LifeMap opens, or right away if an expedition is still recording.

// Service worker: caches the app shell (and map tiles) so the app opens offline.
// A new build takes over and reloads the page on its own (autoUpdate); checking again whenever the
// tab comes back to the foreground means a tab left open also picks up a new version.
if ("serviceWorker" in navigator) registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && navigator.onLine) void reg.update(); });
  }
});

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
