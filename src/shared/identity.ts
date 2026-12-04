import { uuid } from "./ids";

// No accounts exist yet: each device gets a stable local explorer ID.
// When the game backend provides accounts, replace getIdentity() with the logged-in user.
const KEY = "dg.identity";
export interface Identity { id: string; name: string }

export function getIdentity(): Identity {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved?.id) return saved;
  } catch { /* corrupted value: regenerate */ }
  const id = uuid();
  const me = { id, name: "Explorateur " + id.slice(0, 4).toUpperCase() };
  localStorage.setItem(KEY, JSON.stringify(me));
  return me;
}

export function setDisplayName(name: string) {
  const me = getIdentity();
  localStorage.setItem(KEY, JSON.stringify({ ...me, name: name.trim().slice(0, 40) || me.name }));
}
