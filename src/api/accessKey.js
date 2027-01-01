// The shared family access key is typed in once on the connect screen and
// kept in this browser's localStorage. It is deliberately NOT a VITE_* build
// variable: those are compiled into the public JavaScript bundle.
const STORAGE_KEY = "foodtracker.accessKey";

function storage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // storage blocked (e.g. some private-browsing modes)
  }
}

export function getAccessKey() {
  return storage()?.getItem(STORAGE_KEY) || "";
}

export function setAccessKey(key) {
  const s = storage();
  if (!s) return;
  const trimmed = (key || "").trim();
  if (trimmed) s.setItem(STORAGE_KEY, trimmed);
  else s.removeItem(STORAGE_KEY);
}
