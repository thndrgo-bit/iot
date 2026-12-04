import { createStore, useStore } from "./store";
import { setGpsMode } from "./gps/gps";
import { setForcedOffline } from "./connectivity";
import { seedDemoResources } from "../lifemap/demoData";

// DEMO MODE: simulated GPS + fictional resources, all labelled DÉMO and never synced.
export const demoStore = createStore({ on: localStorage.getItem("dg.demo") === "1" });
export const useDemo = () => useStore(demoStore);

export async function setDemo(on: boolean) {
  demoStore.state.on = on; localStorage.setItem("dg.demo", on ? "1" : "0"); demoStore.emit();
  if (on) { await seedDemoResources(); setGpsMode("demo"); }
  else { setForcedOffline(false); setGpsMode("browser"); }
}
