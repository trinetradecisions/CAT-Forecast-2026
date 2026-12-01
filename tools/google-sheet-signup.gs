/**
 * "Get notified" sign-ups -> Google Sheet.
 *
 * Setup (about 5 minutes):
 * 1. Create a blank Google Sheet (e.g. "CAT Forecast sign-ups").
 * 2. In the Sheet: Extensions > Apps Script. Delete the sample code, paste this whole file, save.
 * 3. Deploy > New deployment > type "Web app".
 *      Execute as: Me      Who has access: Anyone
 *    Click Deploy and approve the permission prompt (it only needs access to this Sheet).
 * 4. Copy the Web app URL (ends in /exec) and set SIGNUP_URL in site/src/components/Signup.jsx.
 *
 * After editing this script later, use Deploy > Manage deployments > Edit > New version,
 * so the same URL keeps working.
 *
 * Feature requests (home page "Missing a tool?" box) send a `message` and land in a
 * separate "Requests" tab. They are never de-duplicated: one person can ask for several things.
 */

const SHEET_NAME = "Signups";
const HEADER = ["Time", "Email", "College", "Product", "Page"];
const REQUESTS_SHEET = "Requests";
const REQUESTS_HEADER = ["Time", "Email", "Request", "Page"];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return reply_("ok"); // honeypot filled in: a bot, silently ignore

  const email = String(p.email || "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return reply_("invalid");

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (p.message) {
      const message = String(p.message).trim();
      if (!message) return reply_("invalid");
      const req = ss.getSheetByName(REQUESTS_SHEET) || ss.insertSheet(REQUESTS_SHEET);
      if (req.getLastRow() === 0) req.appendRow(REQUESTS_HEADER);
      req.appendRow([new Date(), email, clean_(message, 1000), clean_(p.page)]);
      return reply_("ok");
    }

    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADER);

    const last = sheet.getLastRow();
    if (last > 1) {
      const existing = sheet.getRange(2, 2, last - 1, 1).getValues().flat();
      if (existing.indexOf(email) !== -1) return reply_("exists");
    }
    sheet.appendRow([new Date(), email, clean_(p.college), clean_(p.product), clean_(p.page)]);
    return reply_("ok");
  } finally {
    lock.releaseLock();
  }
}

// Limit length and stop values being read as spreadsheet formulas.
function clean_(v, max) {
  const s = String(v || "").slice(0, max || 100);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply_(result) {
  return ContentService.createTextOutput(JSON.stringify({ result: result })).setMimeType(ContentService.MimeType.JSON);
}
