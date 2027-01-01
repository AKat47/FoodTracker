import { getAccessKey } from "./accessKey";

const BASE_URL = import.meta.env.VITE_API_URL || "/api";

// ── Shared fetch helper ───────────────────────────────────────────────────────

async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json" };
  const accessKey = getAccessKey();
  if (accessKey) headers["X-Access-Key"] = accessKey;

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  // An error page from the host (e.g. a Vercel timeout) may not be JSON.
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw Object.assign(
      new Error(data.error || `Request failed (${res.status})`),
      { status: res.status }
    );
  }

  return data;
}

// ── Entries API ───────────────────────────────────────────────────────────────

/**
 * Fetch all entries.
 * Optional filters: { category?: string, member?: string }
 */
export async function fetchEntries(filters = {}) {
  const params = new URLSearchParams();
  if (filters.category) params.set("category", filters.category);
  if (filters.member)   params.set("member",   filters.member);
  const qs = params.toString() ? `?${params}` : "";
  return request(`/entries${qs}`);
}

/**
 * Create a new entry.
 * @param {{ category, member, item, amount, date, note }} entry
 */
export async function createEntry(entry) {
  return request("/entries", {
    method: "POST",
    body:   JSON.stringify(entry),
  });
}

/**
 * Update an existing entry by id.
 * @param {string} id
 * @param {{ category, member, item, amount, date, note }} entry
 */
export async function updateEntry(id, entry) {
  return request(`/entries/${id}`, {
    method: "PUT",
    body:   JSON.stringify(entry),
  });
}

/**
 * Delete an entry by id.
 * @param {string} id
 */
export async function deleteEntry(id) {
  return request(`/entries/${id}`, { method: "DELETE" });
}

/**
 * Fetch aggregated stats summary from the server.
 */
export async function fetchStats() {
  return request("/entries/stats/summary");
}

/**
 * Read a bill photo on the server.
 * @param {{ image: string, mediaType: string }} photo  base64 image data
 * @returns {Promise<{ merchant, date, total, category, items }>}
 */
export async function scanReceipt(photo) {
  return request("/scan", {
    method: "POST",
    body:   JSON.stringify(photo),
  });
}
