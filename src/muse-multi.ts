// Muse Multi Agent — lapisan UI tambahan di atas aplikasi aslinya.
// Switcher akun melayang dan grup Agent Room.
import { invoke } from "@tauri-apps/api/core";

type Account = { providerId: string; uuid: string; alias: string; authState: string; quotaText?: string | null };
type Snapshot = { accounts: Account[]; activeAccount: { providerId: string; uuid: string } | null };


const css = `
#mma-fab{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:99990;display:flex;flex-direction:column;gap:10px;align-items:flex-end}
#mma-fab button{border:0;border-radius:999px;min-height:48px;padding:12px 20px;font:700 14px system-ui;background:rgba(37,99,235,.78);color:#fff;backdrop-filter:blur(16px) saturate(150%);-webkit-backdrop-filter:blur(16px) saturate(150%);border:1px solid rgba(255,255,255,.28);box-shadow:0 8px 24px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.35);touch-action:none;user-select:none;cursor:pointer;transition:transform .12s ease}
#mma-fab button:active{transform:scale(.96)}
#mma-fab button.alt{background:rgba(18,24,38,.62);color:#f4f7fc;border:1px solid rgba(255,255,255,.22)}
.mma-panel{position:fixed;inset:auto 0 0 0;z-index:99991;background:rgba(16,22,38,.78);backdrop-filter:blur(22px) saturate(160%);-webkit-backdrop-filter:blur(22px) saturate(160%);color:#f4f7fc;border-top:1px solid rgba(255,255,255,.22);border-radius:22px 22px 0 0;padding:22px 18px calc(env(safe-area-inset-bottom,0px) + 18px);max-height:80vh;overflow:auto;font-family:system-ui;box-shadow:0 -12px 44px rgba(0,0,0,.55)}
.mma-panel::before{content:"";display:block;width:44px;height:5px;border-radius:999px;background:#2e3c58;margin:-8px auto 14px}
.mma-panel h3{margin:0 0 12px;font-size:18px;font-weight:750}
.mma-panel{animation:mma-slide-up .3s cubic-bezier(.22,1,.36,1) both}@keyframes mma-slide-up{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:translateY(0)}}@media (prefers-reduced-motion:reduce){.mma-panel{animation:none}}#mma-ar-msgs{max-height:38vh;overflow-y:auto;scroll-behavior:smooth;padding-right:2px}#mma-new-msg{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 150px);z-index:99992;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:10px 18px;background:rgba(37,99,235,.85);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;font:700 13px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.45);cursor:pointer}.mma-row{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:54px;padding:13px 14px;border:1px solid #212c42;border-radius:14px;margin-bottom:9px;background:rgba(255,255,255,.06);cursor:pointer}
.mma-row:active{background:#182034}
.mma-row.active{border-color:#3b82f6;background:#1a2a47}
.mma-panel input{width:100%;box-sizing:border-box;min-height:46px;padding:12px 14px;border-radius:12px;border:1px solid #2e3c58;background:#0b0f17;color:#f4f7fc;margin-bottom:9px;font-size:14px}
.mma-panel input:focus{outline:none;border-color:#3b82f6;box-shadow:0 0 0 3px rgba(59,130,246,.25)}
.mma-btn{border:0;border-radius:12px;min-height:44px;padding:11px 18px;background:#2563eb;color:#fff;font-weight:700;font-size:14px;cursor:pointer}
.mma-btn:active{transform:scale(.97)}
.mma-btn.ghost{background:#182034;color:#f4f7fc;border:1px solid #2e3c58}
.mma-msg{padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);margin-bottom:7px;font-size:14px;line-height:1.5;white-space:pre-wrap;word-break:break-word}
.mma-msg b{color:#93c5fd}
.mma-note{font-size:12.5px;color:#a3b0c4;margin:8px 0;line-height:1.55}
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
  const newMsgBtn = el(`<button id="mma-new-msg" type="button" style="display:none">Pesan baru ↓</button>`);
  panel.appendChild(newMsgBtn);
  const nearBottom = () => msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight <= 160;
  const scrollMsgsBottom = (smooth = true) => {
    msgs.scrollTo({ top: msgs.scrollHeight, behavior: smooth ? "smooth" : "auto" });
    newMsgBtn.style.display = "none";
  };
  newMsgBtn.addEventListener("click", () => scrollMsgsBottom());
  msgs.addEventListener("scroll", () => { if (nearBottom()) newMsgBtn.style.display = "none"; });
  const addMsg = (name: string, text: string, force = false) => {
    const wasNear = force || nearBottom();
    const m = el(`<div class="mma-msg"><b></b> <span></span></div>`);
    (m.querySelector("b") as HTMLElement).textContent = name;
    (m.querySelector("span") as HTMLElement).textContent = text;
    msgs.appendChild(m);
    if (wasNear) requestAnimationFrame(() => scrollMsgsBottom(!force));
    else newMsgBtn.style.display = "block";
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
      for (const m of r.recentMessages ?? []) addMsg(m.name ?? "?", m.text ?? "", true);
      requestAnimationFrame(() => scrollMsgsBottom(false));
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
function init() {
  const fab = el(`<div id="mma-fab"><button id="mma-switch">Ganti Akun</button><button id="mma-group" class="alt">Grup</button></div>`);
  document.body.appendChild(fab);
  makeFabDraggable(fab);
  fab.querySelector("#mma-switch")?.addEventListener("click", () => { if (!fab.dataset.mmaDragged) openSwitcher(); });
  fab.querySelector("#mma-group")?.addEventListener("click", () => { if (!fab.dataset.mmaDragged) openGroup(); });
  const obs = new MutationObserver(() => { hideNonClaude(); hideMenus(); applyProfile(); checkGroupChatScroll(); });
  obs.observe(document.body, { childList: true, subtree: true });
  hideNonClaude();
  hideMenus();
  applyProfile();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
