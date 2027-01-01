import { toISODate } from "../utils";

export const CATEGORIES = ["Eat Outside", "Buy Outside", "Order In"];

export const MEMBERS = ["Everyone", "Dad", "Mom", "Kid 1", "Kid 2"];

export const EMOJI_MAP = {
  "Eat Outside": "🍽️",
  "Buy Outside": "🛍️",
  "Order In":    "📦",
};

export const COLORS = {
  "Eat Outside": { bg: "#FFF0E6", accent: "#E8642A", light: "#FFD9C0" },
  "Buy Outside": { bg: "#E6F4FF", accent: "#2A7CE8", light: "#C0D9FF" },
  "Order In":    { bg: "#E6FFF0", accent: "#2ABA5E", light: "#C0FFD9" },
};

/** A fresh blank form dated today in the user's local timezone. Call it each
 *  time a form is opened or reset, so the date doesn't go stale past midnight. */
export const blankForm = () => ({
  category: "Eat Outside",
  member:   "Dad",
  item:     "",
  amount:   "",
  date:     toISODate(new Date()),
  note:     "",
});

export const BLANK_FORM = blankForm();

// Legacy Google Sheets sync (src/api/sheetsApi.js, src/hooks/useSheets.js).
// Not used by the app, which stores entries in MongoDB. It only worked inside
// a Claude artifact sandbox that supplies credentials; it has no API key.
export const SHEET_NAME = "FamilyFoodTracker";
export const MCP_URL    = "https://drivemcp.googleapis.com/mcp/v1";
// claude-sonnet-4-20250514 was retired by Anthropic on 2026-06-15.
export const MODEL      = "claude-sonnet-5-6";
