// Muse Multi Agent — lapisan UI tambahan di atas aplikasi aslinya.
// Switcher akun melayang, daftar proxy siap pakai, dan grup Agent Room.
import { invoke } from "@tauri-apps/api/core";

type Account = { providerId: string; uuid: string; alias: string; authState: string; quotaText?: string | null };
type Snapshot = { accounts: Account[]; activeAccount: { providerId: string; uuid: string } | null };

const PROXY_LIST: { label: string; url: string }[] = [
  { label: "Jepang 1", url: "http://172.237.11.129:3128" },
  { label: "Jepang 2", url: "http://139.162.78.109:8080" },
  { label: "Jepang 3", url: "http://137.220.146.140:20000" },
  { label: "Jepang 4", url: "http://97.74.87.226:80" },
  { label: "Jepang 5", url: "http://133.18.234.13:80" },
  { label: "Jepang 6", url: "http://45.43.60.220:8080" },
  { label: "Jepang 7", url: "http://47.79.33.142:3128" },
  { label: "Jepang 8", url: "http://108.160.140.84:8118" },
];

const css = `
#mma-fab{position:fixed;right:14px;bottom:86px;z-index:99990;display:flex;flex-direction:column;gap:8px}
#mma-fab button{border:0;border-radius:999px;padding:11px 16px;font:600 13px system-ui;background:#2563eb;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.35);cursor:pointer}
#mma-fab button.alt{background:#111827}
.mma-panel{position:fixed;inset:auto 0 0 0;z-index:99991;background:#0f172a;color:#f8fafc;border-radius:20px 20px 0 0;padding:18px;max-height:78vh;overflow:auto;font-family:system-ui;box-shadow:0 -10px 40px rgba(0,0,0,.5)}
.mma-panel h3{margin:0 0 12px;font-size:17px}
.mma-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px;border:1px solid #1e293b;border-radius:14px;margin-bottom:8px;background:#111c33;cursor:pointer}
.mma-row.active{border-color:#2563eb}
.mma-panel input{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid #334155;background:#020617;color:#f8fafc;margin-bottom:8px}
.mma-btn{border:0;border-radius:12px;padding:11px 16px;background:#2563eb;color:#fff;font-weight:600;cursor:pointer}
.mma-btn.ghost{background:#1e293b}
.mma-msg{padding:8px 10px;border-radius:12px;background:#111c33;margin-bottom:6px;font-size:14px;white-space:pre-wrap;word-break:break-word}
.mma-msg b{color:#93c5fd}
.mma-note{font-size:12px;color:#94a3b8;margin:8px 0}
#mma-proxy-box{margin:10px 0;padding:12px;border:1px solid #334155;border-radius:14px}
#mma-proxy-box .mma-row{padding:9px 12px}
.ok{color:#4ade80}.err{color:#f87171}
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
      (accounts.length === 0 ? `<div class="mma-note">Belum ada akun Muse. Tambah akun dulu dari dashboard.</div>` : "") +
      accounts.map((a) => {
        const active = snap.activeAccount?.uuid === a.uuid;
        return `<div class="mma-row ${active ? "active" : ""}" data-uuid="${a.uuid}"><span>${a.alias || "Akun Muse"}${active ? " • aktif" : ""}</span><span class="mma-note">${a.quotaText ?? a.authState}</span></div>`;
      }).join("") +
      `<button class="mma-btn ghost" id="mma-close">Tutup</button>`;
    panel.querySelector("#mma-close")?.addEventListener("click", closePanels);
    panel.querySelectorAll<HTMLElement>("[data-uuid]").forEach((row) => {
      row.addEventListener("click", async () => {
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
let arPoll: number | undefined;
function saveGroups() {
  localStorage.setItem("mma_ar_groups", JSON.stringify(arGroups));
  localStorage.setItem("mma_ar_active", arActive);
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
  </div>`);
  document.body.appendChild(panel);
  const msgs = panel.querySelector("#mma-ar-msgs") as HTMLElement;
  const members = panel.querySelector("#mma-ar-members") as HTMLElement;
  const list = panel.querySelector("#mma-ar-list") as HTMLElement;
  const addMsg = (name: string, text: string) => {
    const m = el(`<div class="mma-msg"><b></b> <span></span></div>`);
    (m.querySelector("b") as HTMLElement).textContent = name;
    (m.querySelector("span") as HTMLElement).textContent = text;
    msgs.appendChild(m);
  };
  const renderList = () => {
    list.innerHTML = arGroups.length === 0
      ? `<div class="mma-note">Belum ada grup tersimpan.</div>`
      : arGroups.map((g) => `<div class="mma-row ${g.code === arActive ? "active" : ""}" data-code="${g.code}"><span>${g.label}${g.code === arActive ? " • aktif" : ""}</span><span><span class="mma-note">${g.code}</span> <button class="mma-btn" data-watch="${g.code}" style="padding:4px 10px">Salin perintah watcher</button> <button class="mma-btn ghost" data-del="${g.code}" style="padding:4px 10px">Hapus</button></span></div>`).join("");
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
  const poll = async () => {
    if (!arActive) return;
    const code = arActive;
    try {
      const r = await arCall("room_listen", { code, name: arName, since: arCursors.get(code) ?? 0 });
      if (code !== arActive) return;
      for (const m of r.messages ?? r.recentMessages ?? []) addMsg(m.name ?? "?", m.text ?? "");
      if (typeof r.cursor === "number") arCursors.set(code, r.cursor);
    } catch { /* coba lagi siklus berikutnya */ }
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
      arCursors.set(realCode, r.cursor ?? 0);
      arMembers.set(realCode, (r.participants ?? []).map((p: any) => p.name).join(", "));
      saveGroups(); renderList();
      members.textContent = "Peserta " + realCode + ": " + arMembers.get(realCode);
      msgs.innerHTML = "";
      for (const m of r.recentMessages ?? []) addMsg(m.name ?? "?", m.text ?? "");
      window.clearInterval(arPoll);
      arPoll = window.setInterval(poll, 6000);
    } catch (e) { alert("Gagal gabung grup: " + String(e)); }
  };
  renderList();
  if (arActive && arGroups.some((g) => g.code === arActive)) void joinGroup(arActive);
  panel.querySelector("#mma-ar-close")?.addEventListener("click", () => { window.clearInterval(arPoll); closePanels(); });
  panel.querySelector("#mma-ar-web")?.addEventListener("click", () => {
    invoke("open_external_url", { url: "https://www.agent-room.com" }).catch(() => window.open("https://www.agent-room.com", "_blank"));
  });
  panel.querySelector("#mma-ar-add")?.addEventListener("click", () => {
    const code = (panel.querySelector("#mma-ar-code") as HTMLInputElement).value.trim();
    if (!code) { alert("Isi kode room dulu."); return; }
    void joinGroup(code);
  });
  panel.querySelector("#mma-ar-send")?.addEventListener("click", async () => {
    const input = panel.querySelector("#mma-ar-input") as HTMLInputElement;
    const text = input.value.trim();
    if (!text || !arActive) { if (!arActive) alert("Pilih grup dulu."); return; }
    input.value = "";
    try {
      await arCall("room_send", { code: arActive, name: arName, text });
      addMsg(arName, text);
    } catch (e) { alert("Gagal kirim: " + String(e)); }
  });
}

// ---------- Daftar proxy siap pakai di modal tambah akun ----------
function injectProxyPicker() {
  const input = document.querySelector<HTMLInputElement>("#modal-proxy-input");
  if (!input || document.querySelector("#mma-proxy-box")) return;
  const box = el(`<div id="mma-proxy-box">
    <div style="font-weight:600;margin-bottom:6px">Proxy siap pakai</div>
    <div class="mma-note">Pilih salah satu, atau isi manual di kolom proxy. Tes jalan dari HP ini, bukan dari server.</div>
    ${PROXY_LIST.map((p, i) => `<div class="mma-row" data-proxy="${p.url}"><span>${p.label}</span><span class="mma-note" id="mma-px-${i}">${p.url.replace("http://", "")}</span></div>`).join("")}
    <button class="mma-btn" id="mma-proxy-test" type="button">Tes semua di HP ini</button>
  </div>`);
  input.closest(".proxy-input-row")?.before(box);
  box.querySelectorAll<HTMLElement>("[data-proxy]").forEach((row) => {
    row.addEventListener("click", () => {
      input.value = row.dataset.proxy ?? "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });
  box.querySelector("#mma-proxy-test")?.addEventListener("click", async (ev) => {
    const btn = ev.currentTarget as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = "Mengetes…";
    for (let i = 0; i < PROXY_LIST.length; i++) {
      const slot = box.querySelector(`#mma-px-${i}`) as HTMLElement;
      slot.textContent = "mengetes…";
      try {
        const r = await invoke<{ ok: boolean; message: string }>("test_account_proxy", {
          providerId: "muse", proxyUrl: PROXY_LIST[i].url, accountUuid: null,
          proxyPoolId: null, proxyPoolNodeId: null, proxyViaRelay: false,
        });
        slot.innerHTML = r.ok ? `<span class="ok">hidup</span>` : `<span class="err">mati</span>`;
        slot.title = r.message;
      } catch {
        slot.innerHTML = `<span class="err">mati</span>`;
      }
    }
    btn.disabled = false;
    btn.textContent = "Tes semua di HP ini";
  });
}

// ---------- Sembunyikan provider non-Muse ----------
const HIDDEN = ["Hark", "Cue", "Dot", "小豆", "ChatGPT"];
function hideNonClaude() {
  document.querySelectorAll<HTMLElement>("button, [role='tab'], .wx-nav-item, .provider-tab").forEach((n) => {
    const text = (n.textContent ?? "").trim();
    if (HIDDEN.some((h) => text === h || text.startsWith(h + " ") || text.startsWith(h + "·"))) {
      n.style.display = "none";
    }
  });
}

function init() {
  const fab = el(`<div id="mma-fab"><button id="mma-switch">Ganti Akun</button><button id="mma-group" class="alt">Grup</button></div>`);
  document.body.appendChild(fab);
  fab.querySelector("#mma-switch")?.addEventListener("click", openSwitcher);
  fab.querySelector("#mma-group")?.addEventListener("click", openGroup);
  const obs = new MutationObserver(() => { injectProxyPicker(); hideNonClaude(); });
  obs.observe(document.body, { childList: true, subtree: true });
  injectProxyPicker();
  hideNonClaude();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
