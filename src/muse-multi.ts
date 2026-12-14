// Muse Multi Agent — lapisan UI tambahan di atas aplikasi aslinya.
// Switcher akun melayang, navigasi bawah Ganti Akun, dan Pengaturan.
// Gaya: Stringers design-md/linear (Linear, pilihan Baginda Raja nomor 3): canvas #0E0E10, surface #161618/#1D1D20, hairline putih 7%, ink #EDEDEF/#A0A0A8/#75757D, aksen indigo #5E6AD2 maks 2 per layar, radius panel 14/chip 6/tab capsule, gutter 16.
import { invoke } from "@tauri-apps/api/core";

type Account = { providerId: string; uuid: string; alias: string; authState: string; quotaText?: string | null };
type Snapshot = { accounts: Account[]; activeAccount: { providerId: string; uuid: string } | null; providers?: { id: string; name: string; entryUrl: string; isCustom?: boolean }[]; settings?: { replyNotificationEnabled?: boolean; minimizeToTray?: boolean; globalShortcut?: string } };


const css = `
#mma-fab{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 104px);z-index:99990;display:flex;flex-direction:column;gap:10px;align-items:flex-end}
#mma-fab button{border:0;border-radius:999px;min-height:48px;padding:12px 20px;font:700 13.5px system-ui;letter-spacing:.01em;background:#5E6AD2;color:#fff;backdrop-filter:blur(16px) saturate(150%);-webkit-backdrop-filter:blur(16px) saturate(150%);border:1px solid rgba(255,255,255,.28);box-shadow:0 8px 24px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.35);touch-action:none;user-select:none;cursor:pointer;transition:transform .12s ease}
#mma-fab button:active{transform:scale(.96)}
#mma-fab button.alt{background:rgba(24,21,52,.62);color:#EDEDEF;border:1px solid rgba(255,255,255,.22)}
.mma-panel{position:fixed;inset:auto 0 0 0;z-index:99991;background:rgba(22,22,24,.92);backdrop-filter:blur(22px) saturate(160%);-webkit-backdrop-filter:blur(22px) saturate(160%);color:#EDEDEF;border-top:1px solid rgba(255,255,255,.07);border-radius:14px 14px 0 0;padding:20px 16px calc(env(safe-area-inset-bottom,0px) + 18px);max-height:80vh;overflow:auto;font-family:system-ui;box-shadow:0 -12px 44px rgba(0,0,0,.55)}
.mma-panel::before{content:"";display:block;width:44px;height:5px;border-radius:999px;background:#2e3c58;margin:-8px auto 14px}
.mma-panel h3{margin:0 0 14px;font-size:20px;font-weight:600;letter-spacing:-.01em}
.mma-panel{animation:mma-slide-up .3s cubic-bezier(.22,1,.36,1) both}@keyframes mma-slide-up{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:translateY(0)}}@media (prefers-reduced-motion:reduce){.mma-panel{animation:none}}#mma-new-msg{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 150px);z-index:99992;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:10px 18px;background:linear-gradient(135deg,rgba(99,102,241,.9),rgba(59,130,246,.9));backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;font:700 13px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.45);cursor:pointer}.mma-row{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:56px;padding:13px 16px;border:1px solid rgba(255,255,255,.07);border-radius:14px;margin-bottom:9px;background:#161618;cursor:pointer;transition:background .18s ease,transform .12s ease}
.mma-row:active{background:#182034}
.mma-row.active{border-color:rgba(94,106,210,.55);background:#1D1D20}
.mma-panel input{width:100%;box-sizing:border-box;min-height:46px;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.07);background:#0b0f17;color:#EDEDEF;margin-bottom:9px;font-size:14px}
.mma-panel input:focus{outline:none;border-color:#5E6AD2;box-shadow:0 0 0 3px rgba(94,106,210,.25)}
.mma-btn{border:0;border-radius:999px;min-height:48px;padding:12px 20px;background:#5E6AD2;color:#fff;font-weight:700;font-size:14px;cursor:pointer}
.mma-btn:active{transform:scale(.97)}
.mma-btn.ghost{background:#182034;color:#EDEDEF;border:1px solid #2e3c58}
.mma-msg{padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);margin-bottom:7px;font-size:14px;line-height:1.5;white-space:pre-wrap;word-break:break-word}
.mma-msg b{color:#8F98F5}
.mma-note{font-size:12.5px;color:#A0A0A8;margin:8px 0;line-height:1.55}
.ok{color:#a5b4fc}.err{color:#f87171}
#mma-fab button{position:relative}
.mma-badge{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:#ef4444;color:#fff;font:800 11px/20px system-ui;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.5)}
.mma-badge.inline{position:static;display:inline-block;vertical-align:middle;margin-left:8px}
.mma-avatar{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:0 0 auto;border:1px solid rgba(255,255,255,.3)}
.mma-msg{display:flex;gap:10px;align-items:flex-start}
.mma-msg .mma-msg-body{flex:1;min-width:0}
.mma-setting{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border:1px solid rgba(255,255,255,.07);border-radius:14px;margin-bottom:9px;background:#161618}
.mma-setting .mma-note{margin:4px 0 0}
.mma-switch{position:relative;width:52px;height:30px;flex:0 0 auto;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.14);cursor:pointer;transition:background .2s}
.mma-switch::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:left .2s}
.mma-switch.on{background:#5E6AD2}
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

// ---------- Pengaturan (di halaman Saya) ----------
let hematOn = localStorage.getItem("mma_hemat") === "1";
function openSettings() {
  closePanels();
  const panel = el(`<div class="mma-panel">
    <h3>Pengaturan</h3>
    <div class="mma-setting"><span>Notifikasi balasan agent<div class="mma-note">Saat agent di akun mana pun selesai membalas, muncul notifikasi berisi cuplikan balasannya, termasuk saat aplikasi di latar. Deteksi dua jalur: pemantau riwayat chat dan pemantau tombol Stop di halaman akun yang terbuka/parkir, balasan yang sama hanya dinotifikasi sekali. Selama saklar ini hidup ada notifikasi kecil "Menunggu pesan agent" yang menjaga aplikasi tetap bisa memantau. Bila aplikasi di-force-stop atau dibunuh penghemat baterai, pemantauan berhenti sampai aplikasi dibuka lagi.</div></span><span style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;flex:0 0 auto"><button class="mma-switch" id="mma-set-personal-notif" type="button" aria-label="Notifikasi balasan agent"></button><button class="mma-btn ghost" id="mma-test-notif" type="button">Tes notifikasi</button><span class="mma-note" id="mma-watch-status" style="text-align:right">Status pemantau: memuat…</span><span class="mma-note" id="mma-service-status" style="text-align:right">Penjaga latar: memuat…</span><button class="mma-btn ghost" id="mma-service-restart" type="button">Nyalakan ulang penjaga</button><button class="mma-btn ghost" id="mma-open-notif-settings" type="button">Pengaturan notifikasi Android</button></span></div>
    <div class="mma-setting"><span>Mode hemat kuota<div class="mma-note">Akun Muse dialihkan ke mode ringan bawaan aplikasi (tanpa webview per akun, hemat memori dan data). Matikan untuk kembali ke mode web.</div></span><button class="mma-switch" id="mma-set-hemat" type="button" aria-label="Mode hemat kuota"></button></div>
    <div class="mma-setting"><span>Cadangan pengaturan<div class="mma-note">Ekspor/impor profil, posisi tombol, dan saklar ke file. Tanpa cookie, sesi, atau kata sandi akun.</div></span><span style="display:flex;gap:8px;flex:0 0 auto"><button class="mma-btn ghost" id="mma-export" type="button">Ekspor</button><button class="mma-btn ghost" id="mma-import" type="button">Impor</button></span></div>
    <input id="mma-import-file" type="file" accept=".json,application/json" style="display:none">
    <button class="mma-btn ghost" id="mma-settings-close" type="button">Tutup</button>
  </div>`);
  document.body.appendChild(panel);
  panel.querySelector("#mma-settings-close")?.addEventListener("click", closePanels);
  const hematSwitch = panel.querySelector<HTMLElement>("#mma-set-hemat");
  hematSwitch?.classList.toggle("on", hematOn);
  hematSwitch?.addEventListener("click", async () => {
    hematOn = !hematOn;
    localStorage.setItem("mma_hemat", hematOn ? "1" : "0");
    hematSwitch.classList.toggle("on", hematOn);
    try {
      await invoke("batch_set_lightweight_chat", { enabled: hematOn });
      alert(hematOn ? "Mode hemat kuota hidup: akun Muse memakai mode ringan tanpa webview per akun." : "Mode hemat kuota mati: akun Muse kembali ke mode web.");
    } catch (e) { alert("Gagal mengubah mode hemat kuota: " + String(e)); }
  });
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
  void paintWatchStatus();
  void paintServiceStatus();
  const watchTimer = window.setInterval(() => {
    if (!document.body.contains(panel)) { window.clearInterval(watchTimer); return; }
    void paintWatchStatus();
  }, 10000);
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
    } catch (e) { alert("Tes notifikasi gagal: " + String(e)); }
  });
  panel.querySelector("#mma-export")?.addEventListener("click", async () => {
    const data = {
      aplikasi: "Muse Multi Agent",
      versiCadangan: 2,
      profil: { nama: localStorage.getItem(PROFILE_NAME_KEY) ?? "", foto: localStorage.getItem(PROFILE_PHOTO_KEY) ?? "" },
      posisiTombol: localStorage.getItem("mma_fab_pos") ?? "",
      hematKuota: hematOn,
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
        if (!data || data.aplikasi !== "Muse Multi Agent") {
          alert("File cadangan tidak valid: bukan cadangan Muse Multi Agent.");
          return;
        }
        if (data.profil?.nama) localStorage.setItem(PROFILE_NAME_KEY, String(data.profil.nama));
        if (data.profil?.foto) localStorage.setItem(PROFILE_PHOTO_KEY, String(data.profil.foto));
        if (typeof data.posisiTombol === "string" && data.posisiTombol) localStorage.setItem("mma_fab_pos", data.posisiTombol);
        hematOn = data.hematKuota === true;
        localStorage.setItem("mma_hemat", hematOn ? "1" : "0");
        hematSwitch?.classList.toggle("on", hematOn);
        applyProfile();
        alert("Cadangan dipulihkan.");
      } catch { alert("File cadangan tidak valid: isinya bukan JSON yang benar."); }
    };
    reader.readAsText(file);
  });
}
// Pintu Pengaturan di halaman Saya + navigasi bawah Ganti Akun.
function decorateSettingsEntry() {
  const card = document.querySelector<HTMLElement>(".me-profile-card");
  if (card && !document.querySelector("#mma-settings-entry")) {
    const btn = el(`<button id="mma-settings-entry" class="me-cell" type="button" style="width:100%;text-align:left"><span class="me-cell-main"><span class="me-cell-label">Pengaturan</span><span class="me-cell-sub">Notifikasi balasan agent, penjaga latar, hemat kuota, cadangan</span></span><span class="me-cell-arrow">›</span></button>`);
    btn.addEventListener("click", openSettings);
    card.insertAdjacentElement("afterend", btn);
  }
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
  const fab = el(`<div id="mma-fab"><button id="mma-switch">Ganti Akun</button></div>`);
  document.body.appendChild(fab);
  makeFabDraggable(fab);
  fab.querySelector("#mma-switch")?.addEventListener("click", () => { if (!fab.dataset.mmaDragged) openSwitcher(); });
  const obs = new MutationObserver(() => { hideNonClaude(); hideMenus(); applyProfile(); checkGroupChatScroll(); freezeAvatars(); decorateContactRows(); decorateSettingsEntry(); });
  obs.observe(document.body, { childList: true, subtree: true });
  hideNonClaude();
  hideMenus();
  applyProfile();
  freezeAvatars();
  decorateSettingsEntry();
  document.addEventListener("click", (ev) => { if ((ev.target as HTMLElement).closest("[data-mma-nav-switch]")) openSwitcher(); });
  const reportForeground = () => {
    invoke("mma_set_app_foreground", { foreground: !document.hidden }).catch(() => { /* abaikan */ });
  };
  reportForeground();
  document.addEventListener("visibilitychange", () => { reportForeground(); });
  void refreshAccountCache();
  window.setInterval(() => { void refreshAccountCache(); }, 30000);
  // Izin notifikasi diminta eksplisit di awal: tanpa izin ini Android
  // menyembunyikan notifikasi penjaga maupun balasan agent (akar bug
  // v0.0.5: tidak ada notifikasi sama sekali di HP).
  void (async () => {
    try {
      const granted = await invoke<boolean>("plugin:notification|is_permission_granted");
      if (!granted && localStorage.getItem("mma_notif_asked") !== "1") {
        localStorage.setItem("mma_notif_asked", "1");
        const panel = el(`<div class="mma-panel"><h3>Izinkan notifikasi</h3>
          <div class="mma-note">Supaya balasan agent masuk sebagai notifikasi, aplikasi butuh izin notifikasi Android. Tanpa izin ini tidak ada notifikasi yang tampil sama sekali, termasuk penjaga latar "Menunggu pesan agent".</div>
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
            alert("Izin notifikasi ditolak, jadi notifikasi balasan agent tidak akan tampil. Aktifkan lewat Pengaturan Android > Aplikasi > Muse Multi Agent > Notifikasi, atau tombol Pengaturan notifikasi Android di halaman Saya > Pengaturan.");
          }
        });
      }
    } catch { /* izin tidak tersedia di platform ini */ }
  })();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
