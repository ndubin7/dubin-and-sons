// Dubin & Sons — shared helpers
const API = {
  public: "https://hook.eu1.make.com/sfnmd5oiirry44rx5h1iljl2qp6tbzsr",
  admin: "https://hook.eu1.make.com/i60e4jc5mg5h18vasxekix6k83vovcyx",
};

async function post(url, fields) {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(fields)) body.append(k, v == null ? "" : String(v));
  const res = await fetch(url, { method: "POST", body });
  const text = await res.text();
  try { return JSON.parse(text); }
  catch { throw new Error("Unexpected response: " + text.slice(0, 120)); }
}

const ils = (n) => "₪" + (Math.round(Number(n) * 100) / 100).toLocaleString("en-US");

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function toBool(v) {
  if (typeof v === "boolean") return v;
  return String(v).trim().toUpperCase() === "TRUE";
}

function parseOptions(s) {
  try { const a = JSON.parse(s || "[]"); return Array.isArray(a) ? a : []; } catch { return []; }
}

// Parse the Products tab (header row + rows) into objects
function parseProducts(values) {
  const [head, ...rows] = values || [[]];
  const idx = Object.fromEntries(head.map((h, i) => [h, i]));
  return rows
    .map((r, i) => {
      const g = (k) => (idx[k] != null ? r[idx[k]] : "");
      if (!g("id")) return null;
      const limit = g("stock_limit");
      return {
        row: i + 2,
        id: String(g("id")),
        category: String(g("category") || "Other"),
        name: String(g("name") || ""),
        description: String(g("description") || ""),
        options: parseOptions(g("options_json")),
        unit: String(g("unit") || ""),
        stockLimit: limit === "" || limit == null ? null : Number(limit),
        outOfStock: toBool(g("out_of_stock")),
        active: g("active") === "" ? true : toBool(g("active")),
        sort: Number(g("sort") || 0),
        badge: String(g("badge") || ""),
        sold: Number(g("sold") || 0),
        remaining: g("remaining") === "" || g("remaining") == null ? null : Number(g("remaining")),
        freeSide: toBool(g("free_side")),
      };
    })
    .filter(Boolean);
}

function parseSettings(values) {
  const s = {};
  (values || []).forEach((r) => { if (r[0]) s[r[0]] = r[1] == null ? "" : r[1]; });
  return s;
}

// Israeli mobile → international digits for wa.me
function waNumber(phone) {
  let d = String(phone || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "972" + d.slice(1);
  return d;
}

function nowStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function b64urlEncode(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = ""; bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function starsHtml(n, size = "") {
  n = Math.round(Number(n) || 0);
  let h = `<span class="stars ${size}" aria-label="${n} out of 5 stars">`;
  for (let i = 1; i <= 5; i++) h += `<span class="${i <= n ? "on" : ""}">★</span>`;
  return h + "</span>";
}

function fmtAmount(a, unit) {
  a = Math.round(a * 1000) / 1000;
  if (unit === "kg" && a < 1) return Math.round(a * 1000) + " g";
  return `${a} ${unit}`;
}

// Lovable-style money: ₪1,234.5
const money = (n) => "₪" + Number(n || 0).toLocaleString("en-IL", { maximumFractionDigits: 2 });
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const normCode = (c) => String(c || "").trim().toUpperCase();
