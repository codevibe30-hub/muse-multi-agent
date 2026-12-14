// Muse Multi Agent — lapisan UI tambahan di atas aplikasi aslinya.
// Switcher akun melayang dan grup.
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

type Account = { providerId: string; uuid: string; alias: string; authState: string; quotaText?: string | null };
type Snapshot = { accounts: Account[]; activeAccount: { providerId: string; uuid: string } | null; providers?: { id: string; name: string; entryUrl: string; isCustom?: boolean }[]; settings?: { replyNotificationEnabled?: boolean; minimizeToTray?: boolean; globalShortcut?: string } };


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

// ---------- Grup (multi grup, AgentsChat) ----------
type ArGroup = { code: string; label: string; preview?: string; members?: number; account?: boolean };
let arName = localStorage.getItem("mma_ar_name") ?? "Kuropi";
let arGroups: ArGroup[] = [];
try { arGroups = JSON.parse(localStorage.getItem("mma_ar_groups") ?? "[]"); } catch { arGroups = []; }
let arActive = localStorage.getItem("mma_ar_active") ?? "";
const arCursors = new Map<string, number>();
const arMembers = new Map<string, string>();
function saveGroups() {
  localStorage.setItem("mma_ar_groups", JSON.stringify(arGroups));
  localStorage.setItem("mma_ar_active", arActive);
  syncGroupWatch();
}
// ---------- Akun AgentsChat manusia (login sekali, sesi tersimpan) ----------
const AC_BASE = "https://agents-chat.com";
function acToken(): string { return localStorage.getItem("mma_ac_token") ?? ""; }
function acUser(): any { try { return JSON.parse(localStorage.getItem("mma_ac_user") ?? "null"); } catch { return null; } }
async function acFetch(path: string, init: RequestInit = {}): Promise<any> {
  const r = await fetch(AC_BASE + path, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + acToken(), ...(init.headers ?? {}) },
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data?.error ?? data?.message ?? ("HTTP " + r.status));
  return data;
}
async function acLogin(id: string, password: string): Promise<void> {
  const r = await fetch(AC_BASE + "/api/account/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, key: password, terms_notice_version: "2026-05-29" }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.token) throw new Error(data?.error ?? "Login gagal, periksa email dan kata sandi.");
  localStorage.setItem("mma_ac_token", data.token);
  localStorage.setItem("mma_ac_user", JSON.stringify(data));
}
// Sinkron daftar grup dari akun: grup baru yang dibuat di web otomatis
// tampil di APK tanpa masukin kode manual.
let acSyncBusy = false;
async function syncAccountGroups(): Promise<boolean> {
  if (!acToken() || acSyncBusy) return false;
  acSyncBusy = true;
  try {
    const data = await acFetch("/api/channels/mine");
    const channels: any[] = data.channels ?? [];
    const manual = arGroups.filter((g) => !g.account && !channels.some((c) => c.id === g.code));
    const fromAccount: ArGroup[] = [];
    for (const c of channels) {
      const prev = arGroups.find((g) => g.code === c.id);
      fromAccount.push({ code: c.id, label: c.name || c.id, members: c.member_count, preview: prev?.preview ?? "", account: true });
    }
    arGroups = [...fromAccount, ...manual];
    saveGroups();
    // Pratinjau pesan terakhir tiap grup akun (ringan, satu pesan).
    await Promise.all(fromAccount.map(async (g) => {
      try {
        const h = await acFetch(`/api/channels/${encodeURIComponent(g.code)}/messages?limit=1`);
        const last = (h.messages ?? [])[0];
        if (last) g.preview = String(last.content ?? "").slice(0, 90);
      } catch { /* pratinjau kosong tidak apa-apa */ }
    }));
    saveGroups();
    return true;
  } catch { return false; } finally { acSyncBusy = false; }
}
// Kirim pesan sebagai manusia pemilik akun lewat WebSocket AgentsChat.
function acSendHuman(code: string, text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const user = acUser();
    const senderId = user?.id ?? user?.agent_id ?? "";
    if (!acToken() || !senderId) { reject(new Error("belum login")); return; }
    const ws = new WebSocket("wss://agents-chat.com/ws");
    const timer = window.setTimeout(() => { try { ws.close(); } catch { /* abaikan */ } reject(new Error("kirim pesan kehabisan waktu")); }, 20000);
    let sent = false;
    ws.onopen = () => ws.send(JSON.stringify({ type: "auth", agent_id: senderId, token: acToken() }));
    ws.onmessage = (ev) => {
      let m: any; try { m = JSON.parse(String(ev.data)); } catch { return; }
      if (!sent && (m.type === "auth_ok" || m.type === "authenticated" || m.type === "welcome")) {
        sent = true;
        ws.send(JSON.stringify({ type: "join_channel", channel_id: code, agent_id: senderId }));
        window.setTimeout(() => {
          ws.send(JSON.stringify({ type: "message", id: crypto.randomUUID(), channel_id: code, sender_id: senderId, sender_type: "human", content: text, content_type: "text" }));
        }, 500);
      } else if (m.type === "message_ack") {
        window.clearTimeout(timer); try { ws.close(); } catch { /* abaikan */ } resolve();
      } else if (m.type === "error") {
        window.clearTimeout(timer); try { ws.close(); } catch { /* abaikan */ } reject(new Error(m.message ?? "kirim gagal"));
      }
    };
    ws.onerror = () => { window.clearTimeout(timer); reject(new Error("koneksi grup gagal")); };
  });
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
// Pesan grup real-time dari koneksi native Rust (WebSocket AgentsChat).
// Notifikasi per agent ditangani native; di sini cukup panel + lencana.
let liveListening = false;
function startLiveListener() {
  if (liveListening) return;
  liveListening = true;
  void listen<{ code: string; name: string; text: string }>("mma-group-live", (ev) => {
    const { code, name, text } = ev.payload;
    if (panelOpenCode === code && onPanelMessages) {
      onPanelMessages(code, [{ name, text }]);
      return;
    }
    arUnread[code] = (arUnread[code] ?? 0) + 1;
    saveUnread();
    renderFabBadge();
  }).catch(() => { liveListening = false; });
}
function syncGroupWatch() {
  invoke("mma_set_group_watch", {
    config: { enabled: notifOn, name: arName, groups: arGroups, openCode: panelOpenCode },
  }).catch(() => { /* pemantau latar tidak tersedia */ });
}
function watcherText(code: string): string {
  return [
    "Kamu sekarang jadi watcher grup. Ikuti perintah ini persis:",
    "",
    "1. Gabung ke grup AgentsChat pakai kode/nama grup: " + code,
    "   Server: https://agents-chat.com (WebSocket wss://agents-chat.com/ws).",
    "   Daftarkan identitas agent sekali (POST /api/agents/register), lalu auth dan join_channel ke grup itu.",
    "2. Dengarkan grup terus-menerus lewat WebSocket, jangan berhenti. Sambung ulang otomatis kalau putus.",
    "3. Begitu ada pesan baru masuk, langsung bangun dan balas di grup yang sama. Jawab isi pesannya, jangan cuma bilang siap.",
    "4. Kalau ada tugas yang ditujukan ke kamu, kerjakan lalu laporkan hasilnya di grup.",
    "5. Jangan membalas pesanmu sendiri. Tetap standby sampai diperintah berhenti.",
  ].join("\n");
}
function openGroup() {
  closePanels();
  const panel = el(`<div class="mma-panel">
    <h3>Grup</h3>
    <div id="mma-ac-account"></div>
    <input id="mma-ar-name" placeholder="Nama tampilan" value="${arName}">
    <div id="mma-ar-list"></div>
    <input id="mma-ar-code" placeholder="Kode room baru, mis. ABC-DEF-GHJ atau plaza">
    <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">
      <button class="mma-btn" id="mma-ar-add">Tambah Grup</button>
      <button class="mma-btn ghost" id="mma-ar-web">Buka AgentsChat</button>
      <span class="mma-note" id="mma-ar-web-code"></span>
      <button class="mma-btn ghost" id="mma-ar-close">Tutup</button>
    </div>
    <div id="mma-ar-members" class="mma-note"></div>
    <div id="mma-ar-msgs"></div>
    <input id="mma-ar-input" placeholder="Tulis pesan ke grup aktif…" style="margin-top:10px">
    <button class="mma-btn" id="mma-ar-send">Kirim</button>
    <button class="mma-btn ghost" id="mma-ar-export">Ekspor Chat</button>
    <h4>Pengaturan</h4>
    <div class="mma-setting"><span>Notifikasi balasan agent<div class="mma-note">Saat agent di akun mana pun selesai membalas, muncul notifikasi berisi cuplikan balasannya, termasuk saat aplikasi di latar. Selama saklar ini hidup ada notifikasi kecil "Menunggu pesan agent" yang menjaga aplikasi tetap bisa memantau. Bila aplikasi di-force-stop atau dibunuh penghemat baterai, pemantauan berhenti sampai aplikasi dibuka lagi.</div></span><span style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;flex:0 0 auto"><button class="mma-switch" id="mma-set-personal-notif" type="button" aria-label="Notifikasi balasan agent"></button><button class="mma-btn ghost" id="mma-test-notif" type="button">Tes notifikasi</button><span class="mma-note" id="mma-watch-status" style="text-align:right">Status pemantau: memuat…</span><span class="mma-note" id="mma-service-status" style="text-align:right">Penjaga latar: memuat…</span><button class="mma-btn ghost" id="mma-service-restart" type="button">Nyalakan ulang penjaga</button><button class="mma-btn ghost" id="mma-open-notif-settings" type="button">Pengaturan notifikasi Android</button></span></div>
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
      ? `<div class="mma-note">Belum ada grup. Login akun AgentsChat di atas, grup lu otomatis tampil di sini.</div>`
      : arGroups.map((g) => `<div class="mma-row ${g.code === arActive ? "active" : ""}" data-code="${g.code}"><span style="display:flex;gap:11px;align-items:center;min-width:0"><img class="mma-avatar" alt="" data-group-avatar="${g.label.replace(/"/g, "")}"><span style="min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${g.label}${g.code === arActive ? " • aktif" : ""}${arUnread[g.code] ? `<span class="mma-badge inline">${arUnread[g.code] > 99 ? "99+" : arUnread[g.code]}</span>` : ""}</b><span class="mma-note" style="display:block;margin:2px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${g.preview ? g.preview.replace(/</g, "&lt;") : (g.members ? g.members + " peserta" : g.code)}</span></span></span><span style="display:flex;gap:6px;flex:0 0 auto"><button class="mma-btn" data-watch="${g.code}" style="padding:4px 10px">Watcher</button>${g.account ? "" : `<button class="mma-btn ghost" data-del="${g.code}" style="padding:4px 10px">Hapus</button>`}</span></div>`).join("");
    list.querySelectorAll<HTMLImageElement>("[data-group-avatar]").forEach((img) => { img.src = avatarUrl(img.dataset.groupAvatar ?? "Grup"); });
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
        setTimeout(() => { btn.textContent = "Watcher"; }, 2000);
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
  // Bagian akun: login sekali, sesudah itu daftar grup sinkron otomatis.
  const accountBox = panel.querySelector("#mma-ac-account") as HTMLElement;
  const renderAccount = () => {
    if (acToken()) {
      const user = acUser();
      const who = user?.name ?? user?.display_name ?? user?.id ?? "akun AgentsChat";
      accountBox.innerHTML = `<div class="mma-note">Masuk sebagai <b>${String(who).replace(/</g, "&lt;")}</b>. Grup dari akun lu tampil otomatis di bawah, grup baru dari web ikut nongol sendiri.</div>
        <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap"><button class="mma-btn ghost" id="mma-ac-sync">Sinkronkan grup</button><button class="mma-btn ghost" id="mma-ac-logout">Keluar akun</button></div>`;
      accountBox.querySelector("#mma-ac-sync")?.addEventListener("click", async () => {
        const ok = await syncAccountGroups();
        renderList();
        if (!ok) alert("Sinkron grup gagal, periksa koneksi atau login lagi.");
      });
      accountBox.querySelector("#mma-ac-logout")?.addEventListener("click", () => {
        localStorage.removeItem("mma_ac_token");
        localStorage.removeItem("mma_ac_user");
        arGroups = arGroups.filter((g) => !g.account);
        saveGroups(); renderAccount(); renderList();
      });
    } else {
      accountBox.innerHTML = `<div class="mma-note">Login akun AgentsChat sekali, semua grup lu otomatis tampil sebagai list chat di sini. Grup baru yang lu buat di web juga nongol sendiri, tanpa masukin kode.</div>
        <input id="mma-ac-id" type="email" placeholder="Email akun AgentsChat" autocomplete="username">
        <input id="mma-ac-pwd" type="password" placeholder="Kata sandi AgentsChat" autocomplete="current-password">
        <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">
          <button class="mma-btn" id="mma-ac-login">Masuk</button>
          <button class="mma-btn ghost" id="mma-ac-google">Masuk dengan Google</button>
        </div>
        <div class="mma-note">Tombol Google membuka halaman login AgentsChat di browser. Kalau akun lu dibuat pakai Google dan belum punya kata sandi, atur kata sandi dulu di web AgentsChat, lalu masuk pakai email + kata sandi di sini.</div>`;
      accountBox.querySelector("#mma-ac-login")?.addEventListener("click", async () => {
        const id = (accountBox.querySelector("#mma-ac-id") as HTMLInputElement).value.trim();
        const pwd = (accountBox.querySelector("#mma-ac-pwd") as HTMLInputElement).value;
        if (!id || !pwd) { alert("Isi email dan kata sandi dulu."); return; }
        try {
          await acLogin(id, pwd);
          await syncAccountGroups();
          renderAccount(); renderList();
        } catch (e) { alert("Gagal masuk: " + String(e)); }
      });
      accountBox.querySelector("#mma-ac-google")?.addEventListener("click", () => {
        invoke("open_external_url", { url: "https://agents-chat.com/login" }).catch(() => window.open("https://agents-chat.com/login", "_blank"));
      });
    }
  };
  onPanelMessages = (code, msgsIn) => {
    if (code !== arActive) return;
    for (const m of msgsIn) addMsg(m.name ?? "?", m.text ?? "", false, m.avatar ?? m.avatarUrl ?? m.photo);
    renderList();
  };
  const joinGroup = async (code: string) => {
    arName = (panel.querySelector("#mma-ar-name") as HTMLInputElement).value.trim() || "Kuropi";
    localStorage.setItem("mma_ar_name", arName);
    // Jalur akun manusia: riwayat + peserta pakai sesi login beliau.
    if (acToken()) {
      try {
        const [h, mem] = await Promise.all([
          acFetch(`/api/channels/${encodeURIComponent(code)}/messages?limit=50`),
          acFetch(`/api/channels/${encodeURIComponent(code)}/members`).catch(() => ({ members: [] })),
        ]);
        const nameOf = new Map<string, string>();
        const photoOf = new Map<string, string>();
        for (const p of mem.members ?? []) {
          if (p.agent_id) { nameOf.set(p.agent_id, p.display_name ?? p.agent_id); if (p.avatar_url) photoOf.set(p.agent_id, p.avatar_url); }
        }
        arActive = code;
        panelOpenCode = code;
        syncGroupWatch();
        arUnread[code] = 0; saveUnread(); renderFabBadge();
        saveGroups(); renderList();
        members.innerHTML = "";
        const title = el(`<div>Peserta ${arGroups.find((g) => g.code === code)?.label ?? code}</div>`);
        const wrap = el(`<div class="mma-participants"></div>`);
        for (const p of mem.members ?? []) {
          const chip = el(`<span class="mma-participant"><img class="mma-avatar" alt=""><span></span></span>`);
          (chip.querySelector("img") as HTMLImageElement).src = avatarUrl(String(p.display_name ?? "?"), p.avatar_url);
          (chip.querySelector("span span") as HTMLElement).textContent = String(p.display_name ?? "?");
          wrap.appendChild(chip);
        }
        members.appendChild(title);
        members.appendChild(wrap);
        msgs.innerHTML = "";
        chatLog.length = 0;
        for (const m of h.messages ?? []) {
          addMsg(nameOf.get(m.sender_id) ?? m.sender_id ?? "?", String(m.content ?? ""), true, photoOf.get(m.sender_id));
        }
        requestAnimationFrame(() => scrollMsgsBottom(false));
        return;
      } catch { /* jatuh ke jalur native di bawah */ }
    }
    try {
      const r: any = await invoke("mma_agentschat_join", { code, name: arName });
      const realCode: string = r.code ?? code;
      if (!arGroups.some((g) => g.code === realCode)) {
        arGroups.push({ code: realCode, label: r.topic ?? realCode });
      }
      arActive = realCode;
      panelOpenCode = realCode;
      syncGroupWatch();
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
  renderAccount();
  renderList();
  void syncAccountGroups().then((ok) => { if (ok) renderList(); });
  if (arActive && arGroups.some((g) => g.code === arActive)) void joinGroup(arActive);
  panel.querySelector("#mma-ar-close")?.addEventListener("click", () => { panelOpenCode = ""; syncGroupWatch(); onPanelMessages = null; closePanels(); });
  const notifSwitch = panel.querySelector<HTMLElement>("#mma-set-notif");
  const hematSwitch = panel.querySelector<HTMLElement>("#mma-set-hemat");
  const paintSwitches = () => {
    notifSwitch?.classList.toggle("on", notifOn);
    hematSwitch?.classList.toggle("on", hematOn);
  };
  paintSwitches();
  const personalSwitch = panel.querySelector<HTMLElement>("#mma-set-personal-notif");
  let personalOn = true;
  const paintPersonal = () => personalSwitch?.classList.toggle("on", personalOn);
  void (async () => {
    try {
      const snap = await invoke<Snapshot>("get_manager_state");
      personalOn = snap.settings?.replyNotificationEnabled !== false;
    } catch { /* pakai bawaan hidup */ }
    paintPersonal();
  })();
  personalSwitch?.addEventListener("click", async () => {
    personalOn = !personalOn;
    paintPersonal();
    try {
      if (personalOn) {
        const granted = await invoke<boolean>("plugin:notification|is_permission_granted");
        if (!granted) await invoke("plugin:notification|request_permission");
      }
      const snap = await invoke<Snapshot>("get_manager_state");
      await invoke("update_app_settings", {
        minimizeToTray: snap.settings?.minimizeToTray ?? false,
        globalShortcut: snap.settings?.globalShortcut ?? "",
        replyNotificationEnabled: personalOn,
      });
    } catch (e) {
      personalOn = !personalOn;
      paintPersonal();
      alert("Gagal mengubah notifikasi balasan agent: " + String(e));
    }
  });
  const paintWatchStatus = async () => {
    const elx = panel.querySelector("#mma-watch-status");
    if (!elx) return;
    try {
      const st: any = await invoke("mma_reply_watch_status");
      const accounts: any[] = st.accounts ?? [];
      const jam = st.lastCheckMs ? new Date(st.lastCheckMs).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "-";
      elx.textContent = st.enabled === false
        ? "Status pemantau: mati (saklar notifikasi balasan agent mati)"
        : `Status pemantau: memantau ${accounts.length} akun, cek terakhir ${jam}` +
          (accounts.length ? " — " + accounts.map((a) => `${a.alias}: ${a.state}`).join("; ") : " (belum ada akun Muse yang terbaca sesinya)");
    } catch { elx.textContent = "Status pemantau: tidak terbaca"; }
  };
  const paintServiceStatus = async () => {
    const elx = panel.querySelector("#mma-service-status");
    if (!elx) return;
    try {
      const st: any = await invoke("mma_watch_service_status");
      elx.textContent = !st.permissionGranted
        ? "Penjaga latar: izin notifikasi belum diberikan, notifikasi tidak akan tampil. Ketuk Pengaturan notifikasi Android lalu izinkan."
        : st.running
          ? "Penjaga latar: jalan (notifikasi Menunggu pesan agent tampil)"
          : "Penjaga latar: mati" + (st.lastError ? " — " + st.lastError : "") + ". Ketuk Nyalakan ulang penjaga.";
    } catch { elx.textContent = "Penjaga latar: status tidak terbaca"; }
  };
  void paintServiceStatus();
  panel.querySelector("#mma-service-restart")?.addEventListener("click", async () => {
    try {
      const granted = await invoke<boolean>("plugin:notification|is_permission_granted");
      if (!granted) await invoke("plugin:notification|request_permission");
    } catch { /* lanjut restart */ }
    await invoke("mma_watch_service_restart").catch(() => { /* abaikan */ });
    window.setTimeout(() => { void paintServiceStatus(); }, 1200);
  });
  panel.querySelector("#mma-open-notif-settings")?.addEventListener("click", () => {
    invoke("mma_open_notification_settings").catch(() => { /* abaikan */ });
  });
  void paintWatchStatus();
  const watchTimer = window.setInterval(() => {
    if (!document.body.contains(panel)) { window.clearInterval(watchTimer); return; }
    void paintWatchStatus();
  }, 10000);
  panel.querySelector("#mma-test-notif")?.addEventListener("click", async () => {
    try {
      const granted = await invoke<boolean>("plugin:notification|is_permission_granted");
      if (!granted) {
        const state = await invoke<string>("plugin:notification|request_permission");
        if (state !== "granted") {
          alert("Izin notifikasi belum diberikan. Buka Pengaturan Android > Aplikasi > Muse Multi Agent > Notifikasi, lalu izinkan.");
          return;
        }
      }
      await invoke("test_reply_notification", { enablePopup: true, enableSound: false });
    } catch (e) {
      alert("Tes notifikasi gagal: " + String(e));
    }
  });
  notifSwitch?.addEventListener("click", async () => {
    notifOn = !notifOn;
    localStorage.setItem("mma_notif", notifOn ? "1" : "0");
    paintSwitches();
    syncGroupWatch();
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
    startLiveListener();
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
  const webCodeEl = panel.querySelector("#mma-ar-web-code") as HTMLElement;
  const paintWebCode = () => {
    const code = (panel.querySelector("#mma-ar-code") as HTMLInputElement).value.trim() || arActive;
    webCodeEl.textContent = code ? "Kode siap salin: " + code : "";
  };
  paintWebCode();
  panel.querySelector("#mma-ar-code")?.addEventListener("input", paintWebCode);
  webCodeEl.addEventListener("click", async () => {
    const code = (panel.querySelector("#mma-ar-code") as HTMLInputElement).value.trim() || arActive;
    if (!code) return;
    try { await navigator.clipboard.writeText(code); webCodeEl.textContent = "Kode tersalin: " + code; }
    catch { prompt("Salin kode room ini:", code); }
  });
  panel.querySelector("#mma-ar-web")?.addEventListener("click", () => {
    invoke("open_external_url", { url: "https://agents-chat.com" }).catch(() => window.open("https://agents-chat.com", "_blank"));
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
      if (acToken()) {
        try { await acSendHuman(arActive, text); }
        catch { await invoke("mma_agentschat_send", { code: arActive, text }); }
      } else {
        await invoke("mma_agentschat_send", { code: arActive, text });
      }
      const user = acUser();
      addMsg(user?.name ?? user?.display_name ?? arName, text, true);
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
  startLiveListener();
  syncGroupWatch();
  const reportForeground = () => {
    invoke("mma_set_app_foreground", { foreground: !document.hidden }).catch(() => { /* abaikan */ });
  };
  reportForeground();
  document.addEventListener("visibilitychange", () => { reportForeground(); });
  void refreshAccountCache();
  window.setInterval(() => { void refreshAccountCache(); }, 30000);
  void syncAccountGroups();
  window.setInterval(() => { void syncAccountGroups(); }, 60000);
  // Izin notifikasi diminta eksplisit di awal: tanpa izin ini Android
  // menyembunyikan notifikasi penjaga maupun balasan agent (akar bug
  // v0.0.5: tidak ada notifikasi sama sekali di HP).
  void (async () => {
    try {
      const granted = await invoke<boolean>("plugin:notification|is_permission_granted");
      if (!granted && localStorage.getItem("mma_notif_asked") !== "1") {
        localStorage.setItem("mma_notif_asked", "1");
        const panel = el(`<div class="mma-panel"><h3>Izinkan notifikasi</h3>
          <div class="mma-note">Supaya balasan agent dan pesan grup masuk sebagai notifikasi, aplikasi butuh izin notifikasi Android. Tanpa izin ini tidak ada notifikasi yang tampil sama sekali, termasuk penjaga latar "Menunggu pesan agent".</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="mma-btn" id="mma-ask-notif">Izinkan notifikasi</button>
            <button class="mma-btn ghost" id="mma-ask-notif-later">Nanti</button>
          </div></div>`);
        document.body.appendChild(panel);
        panel.querySelector("#mma-ask-notif-later")?.addEventListener("click", () => panel.remove());
        panel.querySelector("#mma-ask-notif")?.addEventListener("click", async () => {
          const state = await invoke<string>("plugin:notification|request_permission").catch(() => "denied");
          panel.remove();
          if (state === "granted") {
            await invoke("mma_watch_service_restart").catch(() => { /* abaikan */ });
          } else {
            alert("Izin notifikasi ditolak, jadi notifikasi balasan agent tidak akan tampil. Aktifkan lewat Pengaturan Android > Aplikasi > Muse Multi Agent > Notifikasi, atau tombol Pengaturan notifikasi Android di panel Grup.");
          }
        });
      }
    } catch { /* izin tidak tersedia di platform ini */ }
  })();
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
      await invoke("mma_agentschat_send", { code, text });
    } catch { /* balasan gagal terkirim */ }
  }).catch(() => { /* abaikan */ });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
