import { createStore, useStore } from "./store";
import { config } from "./config";

// Internet connectivity — completely separate from GPS reception (GPS needs no Internet).
export const connStore = createStore({
  browserOnline: typeof navigator === "undefined" ? true : navigator.onLine,
  serverReachable: false,
  forcedOffline: false, // demo-mode "simulate connection loss"
  pending: 0,
  syncing: false,
  lastSyncAt: null as number | null,
  lastError: null as string | null
});
export const useConnectivity = () => useStore(connStore);
export const isOnline = () => connStore.state.browserOnline && !connStore.state.forcedOffline;
export const canSync = () => isOnline() && connStore.state.serverReachable;

const listeners = new Set<() => void>();
/** Called whenever connectivity is (re)gained. */
export const onReconnect = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn); };

export async function checkServer(): Promise<boolean> {
  const s = connStore.state;
  if (!isOnline()) { s.serverReachable = false; connStore.emit(); return false; }
  const was = s.serverReachable;
  try {
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 4000);
    const res = await fetch(config.apiBase + "/health", { cache: "no-store", signal: ctrl.signal });
    clearTimeout(t);
    s.serverReachable = res.ok;
  } catch { s.serverReachable = false; }
  connStore.emit();
  if (!was && s.serverReachable) listeners.forEach(l => l());
  return s.serverReachable;
}

export function setForcedOffline(v: boolean) {
  connStore.state.forcedOffline = v; connStore.emit();
  void checkServer();
}

let started = false;
export function startConnectivity() {
  if (started) return; started = true;
  window.addEventListener("online", () => { connStore.state.browserOnline = true; connStore.emit(); void checkServer(); });
  window.addEventListener("offline", () => { connStore.state.browserOnline = false; connStore.state.serverReachable = false; connStore.emit(); });
  void checkServer();
  setInterval(() => void checkServer(), config.sync.healthEveryMs);
}
