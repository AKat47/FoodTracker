const BASE_URL = import.meta.env.VITE_API_URL || "/api";

// ── Shared fetch helper ───────────────────────────────────────────────────────

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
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
