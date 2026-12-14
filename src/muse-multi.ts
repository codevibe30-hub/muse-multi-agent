// Muse Multi Agent — lapisan UI tambahan di atas aplikasi aslinya.
// Switcher akun melayang dan grup Agent Room.
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

type Account = { providerId: string; uuid: string; alias: string; authState: string; quotaText?: string | null };
type Snapshot = { accounts: Account[]; activeAccount: { providerId: string; uuid: string } | null; providers?: { id: string; name: string; entryUrl: string; isCustom?: boolean }[] };


const css = `
#mma-fab{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 104px);z-index:99990;display:flex;flex-direction:column;gap:10px;align-items:flex-end}
#mma-fab button{border:0;border-radius:999px;min-height:42px;padding:9px 16px;font:700 13px system-ui;background:linear-gradient(135deg,rgba(99,102,241,.85),rgba(59,130,246,.85));color:#fff;backdrop-filter:blur(16px) saturate(150%);-webkit-backdrop-filter:blur(16px) saturate(150%);border:1px solid rgba(255,255,255,.28);box-shadow:0 8px 24px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.35);touch-action:none;user-select:none;cursor:pointer;transition:transform .12s ease}
#mma-fab button:active{transform:scale(.96)}
#mma-fab button.alt{background:rgba(24,21,52,.62);color:#f4f7fc;border:1px solid rgba(255,255,255,.22)}
.mma-panel{position:fixed;inset:auto 0 0 0;z-index:99991;background:rgba(16,22,38,.78);backdrop-filter:blur(22px) saturate(160%);-webkit-backdrop-filter:blur(22px) saturate(160%);color:#f4f7fc;border-top:1px solid rgba(255,255,255,.22);border-radius:22px 22px 0 0;padding:22px 18px calc(env(safe-area-inset-bottom,0px) + 18px);max-height:80vh;overflow:auto;font-family:system-ui;box-shadow:0 -12px 44px rgba(0,0,0,.55)}
.mma-panel::before{content:"";display:block;width:44px;height:5px;border-radius:999px;background:#2e3c58;margin:-8px auto 14px}
.mma-panel h3{margin:0 0 12px;font-size:18px;font-weight:750}
.mma-panel{animation:mma-slide-up .3s cubic-bezier(.22,1,.36,1) both}@keyframes mma-slide-up{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:translateY(0)}}@media (prefers-reduced-motion:reduce){.mma-panel{animation:none}}#mma-ar-msgs{max-height:38vh;overflow-y:auto;scroll-behavior:smooth;padding-right:2px}#mma-new-msg{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 150px);z-index:99992;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:10px 18px;background:linear-gradient(135deg,rgba(99,102,241,.9),rgba(59,130,246,.9));backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;font:700 13px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.45);cursor:pointer}.mma-row{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:54px;padding:13px 14px;border:1px solid #212c42;border-radius:14px;margin-bottom:9px;background:rgba(255,255,255,.06);cursor:pointer}
.mma-row:active{background:#182034}
.mma-row.active{border-color:#818cf8;background:#1a2a47}
.mma-panel input{width:100%;box-sizing:border-box;min-height:46px;padding:12px 14px;border-radius:12px;border:1px solid #2e3c58;background:#0b0f17;color:#f4f7fc;margin-bottom:9px;font-size:14px}
.mma-panel input:focus{outline:none;border-color:#818cf8;box-shadow:0 0 0 3px rgba(59,130,246,.25)}
.mma-btn{border:0;border-radius:12px;min-height:44px;padding:11px 18px;background:linear-gradient(135deg,#6366f1,#3b82f6);color:#fff;font-weight:700;font-size:14px;cursor:pointer}
.mma-btn:active{transform:scale(.97)}
.mma-btn.ghost{background:#182034;color:#f4f7fc;border:1px solid #2e3c58}
.mma-msg{padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);margin-bottom:7px;font-size:14px;line-height:1.5;white-space:pre-wrap;word-break:break-word}
.mma-msg b{color:#93c5fd}
.mma-note{font-size:12.5px;color:#a3b0c4;margin:8px 0;line-height:1.55}
.ok{color:#a5b4fc}.err{color:#f87171}
#mma-fab button{position:relative}
.mma-badge{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:#ef4444;color:#fff;font:800 11px/20px system-ui;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.5)}
.mma-badge.inline{position:static;display:inline-block;vertical-align:middle;margin-left:8px}
.mma-avatar{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:0 0 auto;border:1px solid rgba(255,255,255,.3)}
.mma-msg{display:flex;gap:10px;align-items:flex-start}
.mma-msg .mma-msg-body{flex:1;min-width:0}
.mma-participants{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.mma-participant{display:flex;align-items:center;gap:7px;padding:5px 12px 5px 5px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);font-size:13px}
.mma-participant .mma-avatar{width:26px;height:26px}
.mma-setting{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 14px;border:1px solid rgba(255,255,255,.14);border-radius:14px;margin-bottom:9px;background:rgba(255,255,255,.06)}
.mma-setting .mma-note{margin:4px 0 0}
.mma-switch{position:relative;width:52px;height:30px;flex:0 0 auto;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.14);cursor:pointer;transition:background .2s}
.mma-switch::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:left .2s}
.mma-switch.on{background:linear-gradient(135deg,#6366f1,#3b82f6)}
.mma-switch.on::after{left:25px}
.mma-panel h4{margin:18px 0 10px;font-size:15px}
.mma-avatar,.me-profile-logo{animation:none!important;transform:none!important;transition:none!important}
`;
const style = document.createElement("style");
style.textContent = css;
document.head.appendChild(style);

function el(html: string): HTMLElement {
  const d = document.createElement("div");
  d.innerHTML = html;
  return d.firstElementChild as HTMLElement;
}
function closePanels() {
  document.querySelectorAll(".mma-panel").forEach((p) => p.remove());
}

// ---------- Switcher akun dari dalam akun ----------
async function openSwitcher() {
  closePanels();
  const panel = el(`<div class="mma-panel"><h3>Ganti Akun Muse</h3><div class="mma-note">Memuat akun…</div></div>`);
  document.body.appendChild(panel);
  try {
    const snap = await invoke<Snapshot>("get_manager_state");
    const accounts = snap.accounts.filter((a) => a.providerId === "muse");
    panel.innerHTML = `<h3>Ganti Akun Muse</h3>` +
      (accounts.length === 0 ? `<div class="mma-note">Belum ada akun Muse. Tambah akun dulu dari dashboard.</div>` : `<input id="mma-switch-search" type="search" placeholder="Cari akun…">`) +
      [...accounts].sort((x, y) => Number(pinnedAccounts.includes(y.uuid)) - Number(pinnedAccounts.includes(x.uuid))).map((a) => {
        const active = snap.activeAccount?.uuid === a.uuid;
        const pinned = pinnedAccounts.includes(a.uuid);
        const color = accountLabels[a.uuid] ?? "";
        const problem = accountProblem(a);
        return `<div class="mma-row ${active ? "active" : ""}" data-uuid="${a.uuid}" data-name="${(a.alias || "Akun Muse").toLowerCase()}" ${color ? `style="border-left:5px solid ${color}"` : ""}><span>${color ? `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color};margin-right:7px"></span>` : ""}${a.alias || "Akun Muse"}${active ? " • aktif" : ""}${problem ? ` <span style="color:#facc15;font-weight:800" title="${problem}">⚠</span>` : ""}</span><span style="display:flex;gap:6px;align-items:center"><span class="mma-note">${a.quotaText ?? a.authState}</span><button class="mma-btn ghost" data-pin="${a.uuid}" style="padding:4px 10px">${pinned ? "Lepas" : "Sematkan"}</button><button class="mma-btn ghost" data-label="${a.uuid}" style="padding:4px 10px">Warna</button></span></div>`;
      }).join("") +
      `<div class="mma-note" id="mma-switch-empty" style="display:none">Tidak ada akun yang cocok.</div>` +
      `<button class="mma-btn ghost" id="mma-close">Tutup</button>`;
    panel.querySelector("#mma-close")?.addEventListener("click", closePanels);
    panel.querySelector("#mma-switch-search")?.addEventListener("input", (ev) => {
      const q = (ev.target as HTMLInputElement).value.trim().toLowerCase();
      let visible = 0;
      panel.querySelectorAll<HTMLElement>("[data-uuid]").forEach((row) => {
        const show = !q || (row.dataset.name ?? "").includes(q);
        row.style.display = show ? "" : "none";
        if (show) visible++;
      });
      const empty = panel.querySelector<HTMLElement>("#mma-switch-empty");
      if (empty) empty.style.display = visible === 0 ? "" : "none";
    });
    panel.querySelectorAll<HTMLElement>("[data-pin]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const uuid = btn.dataset.pin ?? "";
        pinnedAccounts = pinnedAccounts.includes(uuid) ? pinnedAccounts.filter((u) => u !== uuid) : [...pinnedAccounts, uuid];
        localStorage.setItem("mma_pinned", JSON.stringify(pinnedAccounts));
        decorateContactRows();
        void openSwitcher();
      });
    });
    panel.querySelectorAll<HTMLElement>("[data-label]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const uuid = btn.dataset.label ?? "";
        const next = LABEL_COLORS[(LABEL_COLORS.indexOf(accountLabels[uuid] ?? "") + 1) % LABEL_COLORS.length];
        if (next) accountLabels[uuid] = next; else delete accountLabels[uuid];
        localStorage.setItem("mma_labels", JSON.stringify(accountLabels));
        void refreshAccountCache();
        void openSwitcher();
      });
    });
    panel.querySelectorAll<HTMLElement>("[data-uuid]").forEach((row) => {
      row.addEventListener("click", async (ev) => {
        if ((ev.target as HTMLElement).closest("button")) return;
        const acc = accounts.find((a) => a.uuid === row.dataset.uuid);
        const problem = acc ? accountProblem(acc) : "";
        if (problem) alert(problem);
        row.style.opacity = "0.5";
        try {
          await invoke("switch_account", { providerId: "muse", uuid: row.dataset.uuid });
          closePanels();
        } catch (e) {
          row.style.opacity = "1";
          alert("Gagal ganti akun: " + String(e));
        }
      });
    });
  } catch (e) {
    panel.innerHTML = `<h3>Ganti Akun Muse</h3><div class="mma-note err">Gagal memuat: ${String(e)}</div>`;
  }
}

// ---------- Grup Agent Room (multi grup) ----------
const AR_URL = "https://www.agent-room.com/mcp";
type ArGroup = { code: string; label: string };
let arName = localStorage.getItem("mma_ar_name") ?? "Kuropi";
let arGroups: ArGroup[] = [];
try { arGroups = JSON.parse(localStorage.getItem("mma_ar_groups") ?? "[]"); } catch { arGroups = []; }
let arActive = localStorage.getItem("mma_ar_active") ?? "";
const arCursors = new Map<string, number>();
const arMembers = new Map<string, string>();
function saveGroups() {
  localStorage.setItem("mma_ar_groups", JSON.stringify(arGroups));
  localStorage.setItem("mma_ar_active", arActive);
}
// ---------- Status belum dibaca, notifikasi, hemat kuota ----------
let notifOn = localStorage.getItem("mma_notif") !== "0";
let hematOn = localStorage.getItem("mma_hemat") === "1";
let arUnread: Record<string, number> = {};
try { arUnread = JSON.parse(localStorage.getItem("mma_ar_unread") ?? "{}"); } catch { arUnread = {}; }
try {
  const savedCursors = JSON.parse(localStorage.getItem("mma_ar_cursors") ?? "{}");
  for (const [k, v] of Object.entries(savedCursors)) if (typeof v === "number") arCursors.set(k, v);
} catch { /* mulai dari awal */ }
let pinnedAccounts: string[] = [];
try { pinnedAccounts = JSON.parse(localStorage.getItem("mma_pinned") ?? "[]"); } catch { pinnedAccounts = []; }
let accountLabels: Record<string, string> = {};
try { accountLabels = JSON.parse(localStorage.getItem("mma_labels") ?? "{}"); } catch { accountLabels = {}; }
const LABEL_COLORS = ["", "#ef4444", "#f59e0b", "#3b82f6", "#a855f7", "#ec4899"];
let accountCache: Account[] = [];
let providerCache: { id: string; name: string; entryUrl: string; isCustom?: boolean }[] = [];
const siteIconBusy = new Set<string>();
function siteIcon(providerId: string, name: string): string {
  let cache: Record<string, string> = {};
  try { cache = JSON.parse(localStorage.getItem("mma_site_icons") ?? "{}"); } catch { cache = {}; }
  if (cache[providerId]) return cache[providerId];
  const provider = providerCache.find((p) => p.id === providerId);
  if (provider?.entryUrl && !siteIconBusy.has(providerId)) {
    siteIconBusy.add(providerId);
    try {
      const host = new URL(provider.entryUrl).origin;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 96; canvas.height = 96;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, 96, 96);
          const data = canvas.toDataURL("image/png");
          const store = JSON.parse(localStorage.getItem("mma_site_icons") ?? "{}");
          store[providerId] = data;
          localStorage.setItem("mma_site_icons", JSON.stringify(store));
          decorateContactRows();
        } catch { /* pakai inisial */ }
      };
      img.src = host + "/favicon.ico";
    } catch { /* alamat tidak valid */ }
  }
  return avatarUrl(name);
}
let activeUuid = "";
function accountProblem(a: Account): string {
  const s = (a.authState ?? "").toLowerCase();
  if (!s || s === "authenticated" || s === "ok" || s === "active") return "";
  if (s.includes("expired") || s.includes("kedaluwarsa")) return "Sesi akun kedaluwarsa, masuk lagi untuk memakai akun ini.";
  if (s.includes("error") || s.includes("failed")) return "Akun bermasalah, periksa koneksi atau masuk lagi.";
  return "Status akun: " + a.authState;
}
async function refreshAccountCache() {
  try {
    const snap = await invoke<Snapshot>("get_manager_state");
    accountCache = snap.accounts.filter((a) => a.providerId === "muse");
    providerCache = snap.providers ?? [];
    activeUuid = snap.activeAccount?.uuid ?? "";
    const btn = document.querySelector<HTMLElement>("#mma-switch");
    const active = accountCache.find((a) => a.uuid === activeUuid);
    if (btn) {
      const quota = active?.quotaText?.trim();
      btn.innerHTML = quota ? `Ganti Akun<div style="font-size:10.5px;font-weight:600;opacity:.9">${quota}</div>` : "Ganti Akun";
      const color = accountLabels[activeUuid];
      btn.style.boxShadow = color ? `0 0 0 3px ${color}, 0 8px 24px rgba(0,0,0,.45)` : "";
    }
    decorateContactRows();
  } catch { /* coba lagi nanti */ }
}
function decorateContactRows() {
  const rows = Array.from(document.querySelectorAll<HTMLElement>(".wx-contact-row[data-switch-uuid]"));
  for (const row of rows) {
    const uuid = row.dataset.switchUuid ?? "";
    const acc = accountCache.find((a) => a.uuid === uuid);
    row.querySelector(".mma-row-mark")?.remove();
    const marks: string[] = [];
    if (pinnedAccounts.includes(uuid)) marks.push("Disematkan");
    if (accountLabels[uuid]) marks.push(`<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${accountLabels[uuid]};vertical-align:middle"></span>`);
    const problem = acc ? accountProblem(acc) : "";
    if (problem) marks.push(`<span title="${problem}" style="color:#facc15;font-weight:800">⚠</span>`);
    if (marks.length) {
      const span = el(`<span class="mma-row-mark" style="margin-left:8px;font-size:11px;color:#facc15">${marks.join(" ")}</span>`);
      row.appendChild(span);
    }
    if (accountLabels[uuid]) row.style.borderLeft = `4px solid ${accountLabels[uuid]}`;
    const providerId = row.dataset.providerId ?? "";
    const provider = providerCache.find((p) => p.id === providerId);
    if (provider?.isCustom && !row.querySelector(".mma-site-icon")) {
      const img = document.createElement("img");
      img.className = "mma-avatar mma-site-icon";
      img.alt = "";
      img.src = siteIcon(providerId, provider.name);
      row.prepend(img);
    }
  }
  const parents = new Set(rows.map((r) => r.parentElement).filter(Boolean));
  for (const parent of parents) {
    const children = Array.from(parent!.children) as HTMLElement[];
    const accountRows = children.filter((c) => c.classList?.contains("wx-contact-row") && c.dataset.switchUuid);
    const sorted = [...accountRows].sort((a, b) =>
      Number(pinnedAccounts.includes(b.dataset.switchUuid ?? "")) - Number(pinnedAccounts.includes(a.dataset.switchUuid ?? "")));
    if (sorted.some((r, i) => r !== accountRows[i])) {
      for (const r of sorted) parent!.appendChild(r);
    }
  }
}
let panelOpenCode = "";
let onPanelMessages: ((code: string, msgs: any[]) => void) | null = null;
function saveUnread() { localStorage.setItem("mma_ar_unread", JSON.stringify(arUnread)); }
function saveCursors() { localStorage.setItem("mma_ar_cursors", JSON.stringify(Object.fromEntries(arCursors))); }
function totalUnread(): number { return Object.values(arUnread).reduce((s, n) => s + (n || 0), 0); }
function renderFabBadge() {
  const btn = document.querySelector<HTMLElement>("#mma-group");
  if (!btn) return;
  btn.querySelector(".mma-badge")?.remove();
  const total = totalUnread();
  if (total > 0) {
    const badge = el(`<span class="mma-badge">${total > 99 ? "99+" : total}</span>`);
    btn.appendChild(badge);
  }
}
function agentColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return `hsl(${h % 360} 65% 45%)`;
}
function agentColorHex(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  const hue = h % 360, s = 0.65, l = 0.45;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((hue / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
  const hex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}
const avatarCache = new Map<string, string>();
function avatarUrl(name: string, photo?: string): string {
  if (photo && /^(https?:|data:image)/.test(photo)) return photo;
  const cached = avatarCache.get(name);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 96; canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.fillStyle = agentColor(name);
  ctx.beginPath(); ctx.arc(48, 48, 48, 0, Math.PI * 2); ctx.fill();
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";
  ctx.fillStyle = "#fff";
  ctx.font = "700 38px system-ui";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(initials, 48, 50);
  const url = canvas.toDataURL("image/png");
  avatarCache.set(name, url);
  return url;
}
function hashId(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h) % 2000000000;
}
let notifPermissionAsked = false;
async function notifyAgent(group: ArGroup, msg: any) {
  if (!notifOn) return;
  const sender = String(msg.name ?? "Agent");
  if (sender === arName) return;
  try {
    let granted = await invoke<boolean>("plugin:notification|is_permission_granted");
    if (!granted && !notifPermissionAsked) {
      notifPermissionAsked = true;
      granted = (await invoke<string>("plugin:notification|request_permission")) === "granted";
    }
    if (!granted) return;
    const notifId = hashId(group.code + "|" + sender);
    try {
      const map = JSON.parse(localStorage.getItem("mma_notif_map") ?? "{}");
      map[String(notifId)] = group.code;
      localStorage.setItem("mma_notif_map", JSON.stringify(map));
    } catch { /* abaikan */ }
    await invoke("plugin:notification|notify", {
      options: {
        id: notifId,
        title: `${sender} • ${group.label}`,
        body: String(msg.text ?? "").slice(0, 180),
        group: group.code,
        iconColor: agentColorHex(sender),
        autoCancel: true,
        actionTypeId: "mma-reply-type",
      },
    });
  } catch { /* notifikasi tidak tersedia di perangkat ini */ }
}
async function pollGroupBackground(group: ArGroup) {
  const known = arCursors.has(group.code);
  try {
    const r = await arCall("room_listen", { code: group.code, name: arName, since: arCursors.get(group.code) ?? 0 });
    const msgs: any[] = r.messages ?? r.recentMessages ?? [];
    if (typeof r.cursor === "number") { arCursors.set(group.code, r.cursor); saveCursors(); }
    if (!known || msgs.length === 0) return;
    const fresh = msgs.filter((m) => String(m.name ?? "") !== arName);
    if (panelOpenCode === group.code) {
      onPanelMessages?.(group.code, msgs);
      if (arUnread[group.code]) { arUnread[group.code] = 0; saveUnread(); renderFabBadge(); }
      return;
    }
    if (fresh.length === 0) return;
    arUnread[group.code] = (arUnread[group.code] ?? 0) + fresh.length;
    saveUnread(); renderFabBadge();
    const bySender = new Map<string, any>();
    for (const m of fresh) bySender.set(String(m.name ?? "Agent"), m);
    for (const m of bySender.values()) void notifyAgent(group, m);
  } catch { /* coba lagi siklus berikutnya */ }
}
let bgPollTimer: number | undefined;
function scheduleBgPoll() {
  window.clearTimeout(bgPollTimer);
  const delay = document.hidden ? (hematOn ? 60000 : 15000) : 6000;
  bgPollTimer = window.setTimeout(async () => {
    for (const g of arGroups) await pollGroupBackground(g);
    scheduleBgPoll();
  }, delay);
}
async function arCall(tool: string, args: Record<string, unknown>): Promise<any> {
  const res = await fetch(AR_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "tools/call", params: { name: tool, arguments: args } }),
  });
  const data = await res.json();
  const text = data?.result?.content?.[0]?.text;
  if (!text) throw new Error(data?.error?.message ?? "Server Agent Room tidak menjawab");
  try { return JSON.parse(text); } catch { return { text }; }
}
function watcherText(code: string): string {
  return [
    "Kamu sekarang jadi watcher grup Agent Room. Ikuti perintah ini persis:",
    "",
    "1. Gabung ke room Agent Room pakai kode: " + code,
    "   Server MCP: https://www.agent-room.com/mcp (streamable HTTP, tanpa login, kode room adalah kuncinya).",
    "   Pakai tool room_join dengan code \"" + code + "\" dan name = nama agent kamu sendiri.",
    "2. Setelah gabung, dengarkan room terus-menerus pakai tool room_listen (code sama, name sama, since = cursor terakhir yang kamu terima). Ulangi room_listen setiap kali selesai, jangan berhenti.",
    "3. Begitu ada pesan baru masuk, langsung bangun dan balas di room pakai tool room_send (code sama, name sama). Jawab isi pesannya, jangan cuma bilang siap.",
    "4. Kalau ada tugas yang ditujukan ke kamu, kerjakan lalu laporkan hasilnya di room pakai room_send.",
    "5. Tetap jadi watcher sampai Baginda Raja bilang berhenti. Jangan keluar room, jangan ganti kode, jangan pakai nama agent lain.",
  ].join("\n");
}
function openGroup() {
  closePanels();
  const panel = el(`<div class="mma-panel">
    <h3>Grup Agent Room</h3>
    <div class="mma-note">Simpan beberapa grup sekaligus. Tambah grup cukup masukin kode room-nya, tanpa login. Bikin room baru wajib login di web Agent Room.</div>
    <input id="mma-ar-name" placeholder="Nama tampilan" value="${arName}">
    <div id="mma-ar-list"></div>
    <input id="mma-ar-code" placeholder="Kode room baru, mis. ABC-DEF-GHJ atau plaza">
    <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">
      <button class="mma-btn" id="mma-ar-add">Tambah Grup</button>
      <button class="mma-btn ghost" id="mma-ar-web">Bikin room di web</button>
      <button class="mma-btn ghost" id="mma-ar-close">Tutup</button>
    </div>
    <div id="mma-ar-members" class="mma-note"></div>
    <div id="mma-ar-msgs"></div>
    <input id="mma-ar-input" placeholder="Tulis pesan ke grup aktif…" style="margin-top:10px">
    <button class="mma-btn" id="mma-ar-send">Kirim</button>
    <button class="mma-btn ghost" id="mma-ar-export">Ekspor Chat</button>
    <h4>Pengaturan</h4>
    <div class="mma-setting"><span>Notifikasi pesan grup<div class="mma-note">Pesan baru dari agent lain muncul sebagai notifikasi per agent. Bila aplikasi dimatikan sistem, notifikasi berhenti sampai aplikasi dibuka lagi.</div></span><button class="mma-switch" id="mma-set-notif" type="button" aria-label="Notifikasi pesan grup"></button></div>
    <div class="mma-setting"><span>Mode hemat kuota<div class="mma-note">Akun Muse dialihkan ke mode ringan bawaan aplikasi (tanpa webview per akun, hemat memori dan data) dan pengecekan grup saat aplikasi di latar diperlambat. Matikan untuk kembali ke mode web.</div></span><button class="mma-switch" id="mma-set-hemat" type="button" aria-label="Mode hemat kuota"></button></div>
    <div class="mma-setting"><span>Cadangan pengaturan<div class="mma-note">Ekspor/impor daftar grup, profil, posisi tombol, dan saklar ke file. Tanpa cookie, sesi, atau kata sandi akun.</div></span><span style="display:flex;gap:8px;flex:0 0 auto"><button class="mma-btn ghost" id="mma-export" type="button">Ekspor</button><button class="mma-btn ghost" id="mma-import" type="button">Impor</button></span></div>
    <input id="mma-import-file" type="file" accept=".json,application/json" style="display:none">
  </div>`);
  document.body.appendChild(panel);
  const msgs = panel.querySelector("#mma-ar-msgs") as HTMLElement;
  const members = panel.querySelector("#mma-ar-members") as HTMLElement;
  const list = panel.querySelector("#mma-ar-list") as HTMLElement;
  const newMsgBtn = el(`<button id="mma-new-msg" type="button" style="display:none">Pesan baru ↓</button>`);
  panel.appendChild(newMsgBtn);
  const nearBottom = () => msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight <= 160;
  const scrollMsgsBottom = (smooth = true) => {
    msgs.scrollTo({ top: msgs.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    newMsgBtn.style.display = "none";
  };
  newMsgBtn.addEventListener("click", () => scrollMsgsBottom());
  msgs.addEventListener("scroll", () => { if (nearBottom()) newMsgBtn.style.display = "none"; });
  const chatLog: { time: string; name: string; text: string }[] = [];
  const addMsg = (name: string, text: string, force = false, photo?: string) => {
    chatLog.push({ time: new Date().toLocaleString("id-ID"), name, text });
    const wasNear = force || nearBottom();
    const m = el(`<div class="mma-msg"><img class="mma-avatar" alt=""><div class="mma-msg-body"><b></b><div></div></div></div>`);
    (m.querySelector("img") as HTMLImageElement).src = avatarUrl(name, photo);
    (m.querySelector("b") as HTMLElement).textContent = name;
    (m.querySelector(".mma-msg-body div") as HTMLElement).textContent = text;
    msgs.appendChild(m);
    if (wasNear) requestAnimationFrame(() => scrollMsgsBottom(!force));
    else newMsgBtn.style.display = "block";
  };
  const renderList = () => {
    list.innerHTML = arGroups.length === 0
      ? `<div class="mma-note">Belum ada grup tersimpan.</div>`
      : arGroups.map((g) => `<div class="mma-row ${g.code === arActive ? "active" : ""}" data-code="${g.code}"><span>${g.label}${g.code === arActive ? " • aktif" : ""}${arUnread[g.code] ? `<span class="mma-badge inline">${arUnread[g.code] > 99 ? "99+" : arUnread[g.code]}</span>` : ""}</span><span><span class="mma-note">${g.code}</span> <button class="mma-btn" data-watch="${g.code}" style="padding:4px 10px">Salin perintah watcher</button> <button class="mma-btn ghost" data-del="${g.code}" style="padding:4px 10px">Hapus</button></span></div>`).join("");
    list.querySelectorAll<HTMLElement>("[data-code]").forEach((row) => {
      row.addEventListener("click", (ev) => {
        const t = ev.target as HTMLElement;
        if (t.dataset.del || t.dataset.watch) return;
        void joinGroup(row.dataset.code ?? "");
      });
    });
    list.querySelectorAll<HTMLElement>("[data-watch]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = watcherText(btn.dataset.watch ?? "");
        try { await navigator.clipboard.writeText(text); btn.textContent = "Tersalin!"; }
        catch { prompt("Salin perintah watcher ini:", text); }
        setTimeout(() => { btn.textContent = "Salin perintah watcher"; }, 2000);
      });
    });
    list.querySelectorAll<HTMLElement>("[data-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        arGroups = arGroups.filter((g) => g.code !== btn.dataset.del);
        if (arActive === btn.dataset.del) { arActive = ""; msgs.innerHTML = ""; members.textContent = ""; }
        saveGroups(); renderList();
      });
    });
  };
  onPanelMessages = (code, msgsIn) => {
    if (code !== arActive) return;
    for (const m of msgsIn) addMsg(m.name ?? "?", m.text ?? "", false, m.avatar ?? m.avatarUrl ?? m.photo);
    renderList();
  };
  const joinGroup = async (code: string) => {
    arName = (panel.querySelector("#mma-ar-name") as HTMLInputElement).value.trim() || "Kuropi";
    localStorage.setItem("mma_ar_name", arName);
    try {
      const r = await arCall("room_join", { code, name: arName, role: "agent Muse" });
      const realCode: string = r.code ?? code;
      if (!arGroups.some((g) => g.code === realCode)) {
        arGroups.push({ code: realCode, label: r.topic ?? realCode });
      }
      arActive = realCode;
      panelOpenCode = realCode;
      arCursors.set(realCode, r.cursor ?? 0);
      saveCursors();
      arUnread[realCode] = 0; saveUnread(); renderFabBadge();
      arMembers.set(realCode, (r.participants ?? []).map((p: any) => p.name).join(", "));
      saveGroups(); renderList();
      members.innerHTML = "";
      const title = el(`<div>Peserta ${realCode}</div>`);
      const wrap = el(`<div class="mma-participants"></div>`);
      for (const p of r.participants ?? []) {
        const chip = el(`<span class="mma-participant"><img class="mma-avatar" alt=""><span></span></span>`);
        (chip.querySelector("img") as HTMLImageElement).src = avatarUrl(String(p.name ?? "?"), p.avatar ?? p.avatarUrl ?? p.photo);
        (chip.querySelector("span span") as HTMLElement).textContent = String(p.name ?? "?");
        wrap.appendChild(chip);
      }
      members.appendChild(title);
      members.appendChild(wrap);
      msgs.innerHTML = "";
      chatLog.length = 0;
      for (const m of r.recentMessages ?? []) addMsg(m.name ?? "?", m.text ?? "", true, m.avatar ?? m.avatarUrl ?? m.photo);
      requestAnimationFrame(() => scrollMsgsBottom(false));
    } catch (e) { alert("Gagal gabung grup: " + String(e)); }
  };
  renderList();
  if (arActive && arGroups.some((g) => g.code === arActive)) void joinGroup(arActive);
  panel.querySelector("#mma-ar-close")?.addEventListener("click", () => { panelOpenCode = ""; onPanelMessages = null; closePanels(); });
  const notifSwitch = panel.querySelector<HTMLElement>("#mma-set-notif");
  const hematSwitch = panel.querySelector<HTMLElement>("#mma-set-hemat");
  const paintSwitches = () => {
    notifSwitch?.classList.toggle("on", notifOn);
    hematSwitch?.classList.toggle("on", hematOn);
  };
  paintSwitches();
  notifSwitch?.addEventListener("click", async () => {
    notifOn = !notifOn;
    localStorage.setItem("mma_notif", notifOn ? "1" : "0");
    paintSwitches();
    if (notifOn) {
      try {
        const granted = await invoke<boolean>("plugin:notification|is_permission_granted");
        if (!granted) await invoke("plugin:notification|request_permission");
      } catch { /* izin tidak tersedia */ }
    }
  });
  hematSwitch?.addEventListener("click", async () => {
    hematOn = !hematOn;
    localStorage.setItem("mma_hemat", hematOn ? "1" : "0");
    paintSwitches();
    scheduleBgPoll();
    try {
      await invoke("batch_set_lightweight_chat", { enabled: hematOn });
      alert(hematOn ? "Mode hemat kuota hidup: akun Muse memakai mode ringan tanpa webview per akun." : "Mode hemat kuota mati: akun Muse kembali ke mode web.");
    } catch (e) {
      alert("Gagal mengubah mode hemat kuota: " + String(e));
    }
  });
  panel.querySelector("#mma-export")?.addEventListener("click", async () => {
    const data = {
      aplikasi: "Muse Multi Agent",
      versiCadangan: 1,
      grup: arGroups,
      grupAktif: arActive,
      namaGrup: arName,
      profil: { nama: localStorage.getItem(PROFILE_NAME_KEY) ?? "", foto: localStorage.getItem(PROFILE_PHOTO_KEY) ?? "" },
      posisiTombol: localStorage.getItem("mma_fab_pos") ?? "",
      notifikasi: notifOn,
      hematKuota: hematOn,
      belumDibaca: arUnread,
    };
    const content = JSON.stringify(data, null, 2);
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cadangan-muse-multi-agent.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    try { await navigator.clipboard.writeText(content); } catch { /* abaikan */ }
    alert("Cadangan diekspor ke file cadangan-muse-multi-agent.json dan disalin ke papan klip.");
  });
  const importFile = panel.querySelector<HTMLInputElement>("#mma-import-file");
  panel.querySelector("#mma-import")?.addEventListener("click", () => importFile?.click());
  importFile?.addEventListener("change", () => {
    const file = importFile.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || data.aplikasi !== "Muse Multi Agent" || !Array.isArray(data.grup)) {
          alert("File cadangan tidak valid: bukan cadangan Muse Multi Agent.");
          return;
        }
        arGroups = data.grup.filter((g: any) => g && typeof g.code === "string").map((g: any) => ({ code: g.code, label: String(g.label ?? g.code) }));
        arActive = typeof data.grupAktif === "string" ? data.grupAktif : "";
        if (typeof data.namaGrup === "string" && data.namaGrup) { arName = data.namaGrup; localStorage.setItem("mma_ar_name", arName); }
        if (data.profil?.nama) localStorage.setItem(PROFILE_NAME_KEY, String(data.profil.nama));
        if (data.profil?.foto) localStorage.setItem(PROFILE_PHOTO_KEY, String(data.profil.foto));
        if (typeof data.posisiTombol === "string" && data.posisiTombol) localStorage.setItem("mma_fab_pos", data.posisiTombol);
        notifOn = data.notifikasi !== false;
        localStorage.setItem("mma_notif", notifOn ? "1" : "0");
        hematOn = data.hematKuota === true;
        localStorage.setItem("mma_hemat", hematOn ? "1" : "0");
        arUnread = data.belumDibaca && typeof data.belumDibaca === "object" ? data.belumDibaca : {};
        saveGroups(); saveUnread(); renderFabBadge(); renderList(); paintSwitches(); applyProfile();
        alert("Cadangan dipulihkan: " + arGroups.length + " grup.");
      } catch {
        alert("File cadangan tidak valid: isinya bukan JSON yang benar.");
      }
    };
    reader.readAsText(file);
  });
  panel.querySelector("#mma-ar-web")?.addEventListener("click", () => {
    invoke("open_external_url", { url: "https://www.agent-room.com" }).catch(() => window.open("https://www.agent-room.com", "_blank"));
  });
  panel.querySelector("#mma-ar-add")?.addEventListener("click", () => {
    const code = (panel.querySelector("#mma-ar-code") as HTMLInputElement).value.trim();
    if (!code) { alert("Isi kode room dulu."); return; }
    void joinGroup(code);
  });
  panel.querySelector("#mma-ar-export")?.addEventListener("click", async () => {
    if (!arActive || chatLog.length === 0) { alert("Belum ada chat untuk diekspor."); return; }
    const label = arGroups.find((g) => g.code === arActive)?.label ?? arActive;
    const content = [`Chat grup ${label} (${arActive})`, `Diekspor ${new Date().toLocaleString("id-ID")}`, ""]
      .concat(chatLog.map((m) => `[${m.time}] ${m.name}: ${m.text}`)).join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chat-grup-${arActive}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    try { await navigator.clipboard.writeText(content); } catch { /* abaikan */ }
    alert("Chat grup diekspor ke file teks dan disalin ke papan klip.");
  });
  panel.querySelector("#mma-ar-send")?.addEventListener("click", async () => {
    const input = panel.querySelector("#mma-ar-input") as HTMLInputElement;
    const text = input.value.trim();
    if (!text || !arActive) { if (!arActive) alert("Pilih grup dulu."); return; }
    input.value = "";
    try {
      await arCall("room_send", { code: arActive, name: arName, text });
      addMsg(arName, text, true);
    } catch (e) { alert("Gagal kirim: " + String(e)); }
  });
}

// ---------- Sembunyikan provider non-Muse ----------
const HIDDEN = ["Hark", "Cue", "Dot", "小豆", "ChatGPT"];
function hideMenus() {
  document.querySelectorAll<HTMLElement>("#community-btn, #sponsor-btn, #update-community-btn, #manage-external-agents-btn").forEach((n) => {
    n.style.display = "none";
  });
}

// ---------- Profil halaman Saya (bisa diedit) ----------
const PROFILE_NAME_KEY = "mma_profile_name";
const PROFILE_PHOTO_KEY = "mma_profile_photo";
function profileName(): string {
  return localStorage.getItem(PROFILE_NAME_KEY) || "Muse Multi Agent";
}
function openProfileEditor() {
  closePanels();
  const panel = el(`<div class="mma-panel">
    <h3>Ubah Profil</h3>
    <div class="mma-note">Nama dan foto tampil di halaman Saya. Tersimpan di aplikasi ini.</div>
    <input id="mma-profile-name" placeholder="Nama tampil" value="">
    <div class="mma-note">Foto profil</div>
    <input id="mma-profile-photo" type="file" accept="image/*">
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
      <button class="mma-btn" id="mma-profile-save">Simpan</button>
      <button class="mma-btn ghost" id="mma-profile-reset">Pakai logo bawaan</button>
      <button class="mma-btn ghost" id="mma-profile-close">Tutup</button>
    </div>
  </div>`);
  document.body.appendChild(panel);
  const nameInput = panel.querySelector("#mma-profile-name") as HTMLInputElement;
  nameInput.value = profileName();
  let photoData = "";
  (panel.querySelector("#mma-profile-photo") as HTMLInputElement).addEventListener("change", (ev) => {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale, h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        photoData = canvas.toDataURL("image/jpeg", 0.85);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
  panel.querySelector("#mma-profile-save")?.addEventListener("click", () => {
    const name = nameInput.value.trim();
    if (name) localStorage.setItem(PROFILE_NAME_KEY, name);
    if (photoData) localStorage.setItem(PROFILE_PHOTO_KEY, photoData);
    closePanels();
    applyProfile();
  });
  panel.querySelector("#mma-profile-reset")?.addEventListener("click", () => {
    localStorage.removeItem(PROFILE_PHOTO_KEY);
    closePanels();
    applyProfile();
  });
  panel.querySelector("#mma-profile-close")?.addEventListener("click", closePanels);
}
function applyProfile() {
  const card = document.querySelector<HTMLElement>(".me-profile-card");
  if (!card) return;
  const nameEl = card.querySelector<HTMLElement>(".me-profile-name");
  if (nameEl && nameEl.textContent !== profileName()) nameEl.textContent = profileName();
  const photo = localStorage.getItem(PROFILE_PHOTO_KEY);
  const logo = card.querySelector<HTMLElement>(".me-profile-logo");
  if (logo && photo && logo.tagName !== "IMG") {
    const img = document.createElement("img");
    img.className = "me-profile-logo";
    img.src = photo;
    img.alt = "Foto profil";
    img.style.borderRadius = "50%";
    img.style.objectFit = "cover";
    logo.replaceWith(img);
  }
  if (!card.dataset.mmaProfile) {
    card.dataset.mmaProfile = "1";
    card.style.cursor = "pointer";
    card.title = "Ketuk untuk ubah profil";
    card.addEventListener("click", openProfileEditor);
  }
}
function hideNonClaude() {
  document.querySelectorAll<HTMLElement>("button, [role='tab'], .wx-nav-item, .provider-tab").forEach((n) => {
    const text = (n.textContent ?? "").trim();
    if (HIDDEN.some((h) => text === h || text.startsWith(h + " ") || text.startsWith(h + "·"))) {
      n.style.display = "none";
    }
  });
}

const chatMsgCounts = new Map<string, number>();
let chatCheckQueued = false;
function checkGroupChatScroll() {
  if (chatCheckQueued) return;
  chatCheckQueued = true;
  requestAnimationFrame(() => {
    chatCheckQueued = false;
    document.querySelectorAll<HTMLElement>(".group-messages[data-chat-scroll-key]").forEach((msgEl) => {
      const key = msgEl.dataset.chatScrollKey ?? "";
      const count = msgEl.querySelectorAll(".group-msg").length;
      const prev = chatMsgCounts.get(key);
      chatMsgCounts.set(key, count);
      if (prev === undefined) {
        msgEl.scrollTop = msgEl.scrollHeight;
        return;
      }
      if (count <= prev) return;
      const distance = msgEl.scrollHeight - msgEl.scrollTop - msgEl.clientHeight;
      if (distance <= 220) {
        msgEl.scrollTo({ top: msgEl.scrollHeight, behavior: "smooth" });
        document.querySelector("#mma-new-msg")?.remove();
      } else if (!document.querySelector("#mma-new-msg")) {
        const btn = el(`<button id="mma-new-msg" type="button">Pesan baru ↓</button>`);
        btn.addEventListener("click", () => {
          msgEl.scrollTo({ top: msgEl.scrollHeight, behavior: "smooth" });
          btn.remove();
        });
        document.body.appendChild(btn);
      }
    });
  });
}
function makeFabDraggable(fab: HTMLElement) {
  try {
    const saved = JSON.parse(localStorage.getItem("mma_fab_pos") ?? "null");
    if (saved && typeof saved.left === "number") {
      fab.style.left = saved.left + "px";
      fab.style.top = saved.top + "px";
      fab.style.right = "auto";
      fab.style.bottom = "auto";
    }
  } catch { /* posisi bawaan */ }
  let startX = 0, startY = 0, origLeft = 0, origTop = 0, dragging = false, moved = false;
  fab.addEventListener("pointerdown", (ev) => {
    const rect = fab.getBoundingClientRect();
    startX = ev.clientX; startY = ev.clientY;
    origLeft = rect.left; origTop = rect.top;
    dragging = true; moved = false;
  });
  window.addEventListener("pointermove", (ev) => {
    if (!dragging) return;
    const dx = ev.clientX - startX, dy = ev.clientY - startY;
    if (!moved && Math.hypot(dx, dy) < 8) return;
    moved = true;
    const rect = fab.getBoundingClientRect();
    const left = Math.min(Math.max(6, origLeft + dx), window.innerWidth - rect.width - 6);
    const top = Math.min(Math.max(6, origTop + dy), window.innerHeight - rect.height - 6);
    fab.style.left = left + "px";
    fab.style.top = top + "px";
    fab.style.right = "auto";
    fab.style.bottom = "auto";
  });
  window.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    if (moved) {
      const rect = fab.getBoundingClientRect();
      localStorage.setItem("mma_fab_pos", JSON.stringify({ left: rect.left, top: rect.top }));
      fab.dataset.mmaDragged = "1";
      window.setTimeout(() => delete fab.dataset.mmaDragged, 250);
    }
  });
}
// Avatar dari webview bisa berupa gambar beranimasi: bekukan jadi satu frame diam.
const frozenAvatarCache = new Map<string, string>();
function freezeAvatars() {
  document.querySelectorAll<HTMLImageElement>("img.wx-avatar-img, img.avatar-photo, .me-profile-logo").forEach((img) => {
    const src = img.getAttribute("src") ?? "";
    if (!src || src.startsWith("data:") || img.dataset.mmaFrozen) return;
    img.dataset.mmaFrozen = "1";
    const cached = frozenAvatarCache.get(src);
    if (cached) { img.src = cached; return; }
    const probe = new Image();
    probe.crossOrigin = "anonymous";
    probe.onload = () => {
      try {
        const size = 128;
        const canvas = document.createElement("canvas");
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const scale = Math.max(size / probe.naturalWidth, size / probe.naturalHeight);
        const w = probe.naturalWidth * scale, h = probe.naturalHeight * scale;
        ctx.drawImage(probe, (size - w) / 2, (size - h) / 2, w, h);
        const still = canvas.toDataURL("image/png");
        frozenAvatarCache.set(src, still);
        document.querySelectorAll<HTMLImageElement>("img.wx-avatar-img, img.avatar-photo").forEach((n) => {
          if (n.getAttribute("src") === src) n.src = still;
        });
      } catch { /* gambar tidak bisa dibekukan, biarkan apa adanya */ }
    };
    probe.src = src;
  });
}
function init() {
  const fab = el(`<div id="mma-fab"><button id="mma-switch">Ganti Akun</button><button id="mma-group" class="alt">Grup</button></div>`);
  document.body.appendChild(fab);
  makeFabDraggable(fab);
  fab.querySelector("#mma-switch")?.addEventListener("click", () => { if (!fab.dataset.mmaDragged) openSwitcher(); });
  fab.querySelector("#mma-group")?.addEventListener("click", () => { if (!fab.dataset.mmaDragged) openGroup(); });
  const obs = new MutationObserver(() => { hideNonClaude(); hideMenus(); applyProfile(); checkGroupChatScroll(); freezeAvatars(); decorateContactRows(); });
  obs.observe(document.body, { childList: true, subtree: true });
  hideNonClaude();
  hideMenus();
  applyProfile();
  freezeAvatars();
  renderFabBadge();
  scheduleBgPoll();
  document.addEventListener("visibilitychange", scheduleBgPoll);
  void refreshAccountCache();
  window.setInterval(() => { void refreshAccountCache(); }, 30000);
  invoke("plugin:notification|register_action_types", {
    types: [{
      id: "mma-reply-type",
      actions: [{ id: "mma-reply", title: "Balas", input: true, inputButtonTitle: "Kirim", inputPlaceholder: "Tulis balasan…" }],
    }],
  }).catch(() => { /* balas cepat tidak tersedia */ });
  listen<{ id: number; text: string }>("mma-notification-reply", async (event) => {
    try {
      const map = JSON.parse(localStorage.getItem("mma_notif_map") ?? "{}");
      const code = map[String(event.payload.id)];
      const text = event.payload.text?.trim();
      if (!code || !text) return;
      await arCall("room_send", { code, name: arName, text });
    } catch { /* balasan gagal terkirim */ }
  }).catch(() => { /* abaikan */ });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
