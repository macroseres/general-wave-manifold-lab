// localStorage that never throws. Reading `localStorage` itself throws when the
// browser blocks site data, and setItem throws when the quota is full; a
// preference that cannot be read or kept must not stop the app.

export function readStored(key) {
  try { return globalThis.localStorage?.getItem(key) ?? null } catch { return null }
}

export function writeStored(key, value) {
  try { globalThis.localStorage?.setItem(key, value); return true } catch { return false }
}
