import { useSyncExternalStore } from "react";

/** Minimal external store: mutate state in place, then call emit(). */
export function createStore<T extends object>(state: T) {
  let version = 0;
  const listeners = new Set<() => void>();
  return {
    state,
    emit() { version++; listeners.forEach(l => l()); },
    subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
    getVersion: () => version
  };
}

export function useStore<T extends object>(store: ReturnType<typeof createStore<T>>): T {
  useSyncExternalStore(store.subscribe, store.getVersion, store.getVersion);
  return store.state;
}
