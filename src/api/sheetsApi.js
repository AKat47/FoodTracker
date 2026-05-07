import { SHEET_NAME, MCP_URL, MODEL } from "../constants";

// ─── Low-level ────────────────────────────────────────────────────────────────

/** Call Claude with the Drive MCP attached; always returns { text } */
async function callClaude(userPrompt) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model:      MODEL,
      max_tokens: 1000,
      system: `You are a Google Sheets data assistant. You help read and write data to a Google Sheet named "${SHEET_NAME}".
The sheet has these columns in row 1 (header): ID | Date | Category | Member | Item | Amount | Note
Always respond with ONLY valid JSON. No markdown, no explanation.`,
      messages:   [{ role: "user", content: userPrompt }],
      mcp_servers: [{ type: "url", url: MCP_URL, name: "google-drive-mcp" }],
    }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  const data = await res.json();
  const text = data.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("");
  return { text };
}

/** Strip markdown fences and parse JSON */
function parseJSON(text) {
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

// ─── Data mappers ─────────────────────────────────────────────────────────────

/** Sheet row array → entry object */
export function rowToEntry(row) {
  if (!row || row.length < 6) return null;
  const [id, date, category, member, item, amount, note = ""] = row;
  if (!id || !item) return null;
  return {
    id:       String(id),
    date,
    category,
    member,
    item,
    amount:   Number(amount) || 0,
    note,
  };
}

/** Entry object → sheet row array */
export function entryToRow(e) {
  return [
    String(e.id),
    e.date,
    e.category,
    e.member,
    e.item,
    String(e.amount),
    e.note || "",
  ];
}

// ─── Sheet operations ─────────────────────────────────────────────────────────

/** Find + read the sheet, or return { found: false } */
export async function sheetsLoad() {
  const { text } = await callClaude(`
Find the Google Sheet named "${SHEET_NAME}" in Google Drive.
Read ALL rows from it (including the header row).
Return ONLY a JSON object with this shape:
{"found": true, "spreadsheetId": "...", "rows": [["ID","Date","Category","Member","Item","Amount","Note"], ...all data rows...]}
If the sheet does not exist yet, return: {"found": false}
`);
  return parseJSON(text);
}

/** Create the sheet with correct column headers */
export async function sheetsCreate() {
  const { text } = await callClaude(`
Create a new Google Sheet named "${SHEET_NAME}" in Google Drive.
Add a header row with these exact columns: ID | Date | Category | Member | Item | Amount | Note
Return ONLY a JSON object: {"spreadsheetId": "...", "success": true}
`);
  return parseJSON(text);
}

/** Append one new row for a new entry */
export async function sheetsAppendRow(spreadsheetId, entry) {
  const { text } = await callClaude(`
Append exactly ONE new data row to the Google Sheet with spreadsheetId "${spreadsheetId}".
The row data (as an array) is: ${JSON.stringify(entryToRow(entry))}
Add it after the last existing row.
Return ONLY: {"success": true}
`);
  return parseJSON(text);
}

/** Clear all data rows and rewrite them (used for edits + deletes) */
export async function sheetsUpdateAllRows(spreadsheetId, entries) {
  const { text } = await callClaude(`
In the Google Sheet with spreadsheetId "${spreadsheetId}":
1. Clear all rows AFTER row 1 (keep the header row).
2. Write these rows starting from row 2: ${JSON.stringify(entries.map(entryToRow))}
Return ONLY: {"success": true}
`);
  return parseJSON(text);
}
