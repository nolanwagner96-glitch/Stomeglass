const CONFIG = {
  SUPABASE_URL: "https://mttaaaygqrlvhrikfdxt.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_Mgk1wUkfh0Ga0oCTNxmiTQ_uCOBVGg6",

  STRIPE_LINKS: {
    "stormglass":     "https://buy.stripe.com/dRmdR93ldg7I1BRd8C8Zq00",
    "stormglass-max": "https://buy.stripe.com/fZufZh6xp1cOdkzecG8Zq01",
    "somnia":         "https://buy.stripe.com/eVqfZhcVN1cO2FVfgK8Zq02",
    "bubble-glass":   "https://buy.stripe.com/7sY9ATf3V6x8a8nd8C8Zq03",
    "lightglass":     "https://buy.stripe.com/5kQ7sL091dZA3JZ7Oi8Zq05",
  },

  COMING_SOON: [],

  CONTACT_EMAIL: "",

  OWNER_EMAIL: "nolanwagner96@gmail.com",
};

const PACKS = {
  "lightglass":     { name: "Lightglass",     price: 8,  file: "Lightglass.zip",     blurb: "Ray traced + textures + music", extra: { file: "Lightglass-Textures.zip", label: "▦ Textures" }, extra2: { file: "Lightglass-Music.zip", label: "♪ Music + menu" } },
  "stormglass":     { name: "Stormglass",     price: 2,  file: "Stormglass.zip",     blurb: "Realistic", extra: { file: "Stormglass-Menu.zip", label: "▣ Menu" } },
  "stormglass-max": { name: "Stormglass Max", price: 4, file: "Stormglass-Max.zip", blurb: "Ultra realistic", extra: { file: "Stormglass-Max-Menu.zip", label: "▣ Menu" } },
  "somnia":         { name: "Somnia",         price: 3,  file: "Somnia.zip",         blurb: "Dreamcore", extra: { file: "Somnia-Menu.zip", label: "▣ Menu" } },
  "bubble-glass":   { name: "Bubble Glass",   price: 3,  file: "Bubble-Glass.zip",   blurb: "Frutiger Aero + music", extra: { file: "Bubble-Glass-Music.zip", label: "♪ Music pack" }, extra2: { file: "Bubble-Glass-Menu.zip", label: "▣ Menu" } },
};
const KEYS = Object.keys(PACKS);
const soon = key => CONFIG.COMING_SOON.includes(key);
const isOwner = () => !!(state.user && state.user.email && state.user.email.toLowerCase() === CONFIG.OWNER_EMAIL.toLowerCase());
const linkFor = key => (CONFIG.STRIPE_LINKS[key] || "").trim();

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const DEMO = ["paid", "owner", "guest"].includes(params.get("demo")) ? params.get("demo") : null;
const READY = !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY && window.supabase);
const LOCAL = !READY && !!window.OWNER_VAULT;
const SESSION_DAYS = 14;
let vaultKey = null;
const unb64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
async function vaultUnlock(pw) {
  const V = window.OWNER_VAULT;
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb64(V.salt), iterations: V.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, true, ["decrypt"]);
  try { await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(V.check.iv) }, key, unb64(V.check.data)); return key; }
  catch (e) { return null; }
}
async function vaultFile(key) {
  const f = window.OWNER_VAULT.files[key];
  return new Blob([await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(f.iv) }, vaultKey, unb64(f.data))], { type: "application/zip" });
}
async function saveOwnerSession(email) {
  const raw = await crypto.subtle.exportKey("raw", vaultKey);
  store.set("nd_owner", JSON.stringify({ email, key: b64(raw), exp: Date.now() + SESSION_DAYS * 864e5 }));
}
async function loadOwnerSession() {
  try {
    const s = JSON.parse(store.get("nd_owner") || "null");
    if (!s || Date.now() > s.exp) { store.del("nd_owner"); return null; }
    vaultKey = await crypto.subtle.importKey("raw", unb64(s.key), "AES-GCM", true, ["decrypt"]);
    return { id: "owner", email: s.email };
  } catch (e) { store.del("nd_owner"); return null; }
}
const sb = READY ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY) : null;
const state = { user: null, owned: new Set(), pending: null, wantBuy: null, mode: "login" };
let demoPaid = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const GOOGLE = '<svg class="gicon" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 38.2 44 33 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

const BAG = '<span class="bag" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" fill="currentColor" opacity=".18"/><path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8zM9 10V7a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 4200);
}

function render() {
  const u = state.user;
  $("login-btn").hidden = !!u;
  $("who").hidden = !u;
  if (u) {
    $("who-email").textContent = u.email || "Signed in";
    $("who-av").textContent = (u.email || "N")[0].toUpperCase();
  }
  $("nav-owned").hidden = state.owned.size === 0;

  document.querySelectorAll(".buy").forEach(btn => {
    const key = btn.dataset.pack, p = PACKS[key];
    btn.classList.toggle("soon", soon(key) && !state.owned.has(key));
    if (state.owned.has(key)) btn.innerHTML = soon(key) ? "Early access · Download" : "Owned · Download";
    else if (soon(key)) btn.innerHTML = "Coming soon";
    else btn.innerHTML = BAG + "<span>Buy " + p.name + '</span> <span class="price">$' + p.price + "</span>";
    btn.classList.toggle("shop", !state.owned.has(key) && !soon(key));
  });
  document.querySelectorAll("[data-note]").forEach(el => {
    const key = el.dataset.note;
    if (state.owned.has(key)) el.textContent = isOwner() ? "Owner access: you have every pack." : "You own this pack.";
    else if (soon(key)) el.textContent = "Coming soon. Check back here!";
    else if (!u) el.textContent = "You'll log in first. Your pack is saved to your account.";
    else if (!linkFor(key) && !DEMO) el.textContent = "Checkout opens soon.";
    else el.textContent = "Secure checkout with Stripe.";
  });
  $("lg-ribbon").textContent = soon("lightglass") ? "Coming soon" : "New";
  document.querySelectorAll('.chip span, thead th span').forEach(sp => {
    const key = sp.closest("[data-pack]") && sp.closest("[data-pack]").dataset.pack;
    if (key && PACKS[key]) sp.textContent = soon(key) ? "Coming soon" : "$" + PACKS[key].price;
  });
  renderLibrary();
}

async function checkOwned() {
  const owned = new Set();
  if (DEMO) {
    if (isOwner()) KEYS.forEach(k => owned.add(k));
    if (demoPaid && Date.now() > demoPaid.at) owned.add(demoPaid.key);
    return owned;
  }
  if (!state.user) return owned;
  if (isOwner()) { KEYS.forEach(k => owned.add(k)); return owned; }
  if (!sb) return owned;
  const { data, error } = await sb.from("purchases").select("product");
  if (error) { console.warn(error); return owned; }
  data.forEach(r => { if (PACKS[r.product]) owned.add(r.product); });
  return owned;
}

function setMode(mode) {
  state.mode = mode;
  const t = { login: "Log in", signup: "Create account", forgot: "Reset password" }[mode];
  $("login-title").textContent = t;
  $("login-submit").textContent = { login: "Log in", signup: "Create account", forgot: "Send reset link" }[mode];
  $("pw-field").hidden = mode === "forgot";
  $("lg-pass").autocomplete = mode === "signup" ? "new-password" : "current-password";
  if (!$("mode-btn")) { $("login-submit").textContent = "Log in"; setMsg(""); return; }
  $("mode-btn").textContent = mode === "login" ? "New here? Create an account" : "Have an account? Log in";
  $("forgot-btn").hidden = mode !== "login";
  if ($("google-btn")) $("google-btn").hidden = mode === "forgot";
  const or = document.querySelector("#login .or"); if (or) or.hidden = mode === "forgot";
  setMsg("");
}
function setMsg(text, kind) {
  const m = $("login-msg");
  m.textContent = text;
  m.className = "msg" + (kind ? " " + kind : "");
}
function openLogin(forKey) {
  state.wantBuy = forKey || null;
  setMode("login");
  $("login-why").innerHTML = forKey
    ? "Log in first to buy <b>" + PACKS[forKey].name + "</b>. Your pack will be saved to your account."
    : "Log in to buy packs and download the ones you own.";
  if (!READY && !DEMO) $("login-why").innerHTML += "<br><br>Accounts aren't open yet. Only the owner can log in right now.";
  const m = $("login");
  m.hidden = false;
  requestAnimationFrame(() => m.classList.add("show"));
  setTimeout(() => $("lg-email").focus(), 50);
}
function closeLogin() {
  const m = $("login");
  m.classList.remove("show");
  setTimeout(() => { m.hidden = true; }, 250);
}
function rememberBuy() { if (state.wantBuy) store.set("nd_after_login", "buy:" + state.wantBuy); }

async function googleLogin() {
  if (DEMO) return fakeLogin("you@gmail.com");
  if (!sb) return setMsg("Accounts aren't open yet. Check back soon!", "err");
  rememberBuy();
  await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
}

async function fakeLogin(email) {
  state.user = { id: "demo", email };
  state.owned = await checkOwned();
  render();
  closeLogin();
  toast("Logged in as " + email + " (demo).");
  afterLogin();
}

async function submitLogin(e) {
  e.preventDefault();
  const email = $("lg-email").value.trim();
  const pass = $("lg-pass").value;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setMsg("Enter a real email address.", "err");
  if (state.mode !== "forgot" && pass.length < 8) return setMsg("Passwords are at least 8 characters.", "err");
  if (DEMO) return state.mode === "forgot" ? setMsg("Demo: a reset link would be emailed.", "ok") : fakeLogin(email);
  if (LOCAL) {
    if (email.toLowerCase() !== CONFIG.OWNER_EMAIL.toLowerCase()) return setMsg("Accounts aren't open yet. Only the owner can log in right now.", "err");
    const btn = $("login-submit");
    btn.disabled = true; setMsg("Checking…");
    const key = await vaultUnlock(pass);
    btn.disabled = false;
    if (!key) return setMsg("Wrong email or password.", "err");
    vaultKey = key;
    await saveOwnerSession(email.toLowerCase());
    state.user = { id: "owner", email: email.toLowerCase() };
    state.owned = await checkOwned();
    render(); closeLogin(); showOwner(true);
    toast("Welcome back! Every pack is unlocked.");
    return;
  }
  if (!sb) return setMsg("Accounts aren't open yet. Check back soon!", "err");
  const btn = $("login-submit");
  btn.disabled = true;
  try {
    if (state.mode === "login") {
      const { error } = await sb.auth.signInWithPassword({ email, password: pass });
      if (error) return setMsg(error.message.includes("Invalid") ? "Wrong email or password." : error.message, "err");
      closeLogin();
      const { data: sd } = await sb.auth.getSession();
      state.user = sd.session ? sd.session.user : null;
      await refresh();
      afterLogin();
    } else if (state.mode === "signup") {
      rememberBuy();
      const { data, error } = await sb.auth.signUp({ email, password: pass, options: { emailRedirectTo: location.origin + location.pathname } });
      if (error) return setMsg(error.message, "err");
      if (data.session) { closeLogin(); state.user = data.session.user; await refresh(); afterLogin(); }
      else setMsg("Almost done! Check your email and click the link to confirm your account.", "ok");
    } else {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) return setMsg(error.message, "err");
      setMsg("If that email has an account, a reset link is on its way.", "ok");
    }
  } finally {
    btn.disabled = false;
  }
}

async function saveNewPassword(e) {
  e.preventDefault();
  const pass = $("np-pass").value, msg = $("newpw-msg");
  if (pass.length < 8) { msg.className = "msg err"; msg.textContent = "At least 8 characters."; return; }
  const { error } = await sb.auth.updateUser({ password: pass });
  if (error) { msg.className = "msg err"; msg.textContent = error.message; return; }
  $("newpw").classList.remove("show");
  setTimeout(() => { $("newpw").hidden = true; }, 250);
  toast("Password saved. You're logged in.");
}

function afterLogin() {
  const saved = store.get("nd_after_login") || "";
  if (!state.wantBuy && saved.startsWith("key:")) { store.del("nd_after_login"); return openRedeem(saved.slice(4), true); }
  const intent = state.wantBuy || (saved.startsWith("buy:") ? saved.slice(4) : null);
  store.del("nd_after_login");
  state.wantBuy = null;
  if (!intent || !PACKS[intent]) return;
  if (state.owned.has(intent)) return showOwner(true);
  if (soon(intent)) return;
  if (DEMO) { location.href = location.pathname + "?demo=paid&pack=" + intent; return; }
  if (linkFor(intent)) goToStripe(intent);
  else toast(PACKS[intent].name + " checkout opens soon.");
}

async function logout() {
  if (sb) await sb.auth.signOut();
  store.del("nd_owner"); vaultKey = null;
  state.user = null; state.owned = new Set();
  $("owner").hidden = true;
  render();
  renderFbForm(); loadFeedback(); loadKeys();
  toast("Logged out.");
}

function goToStripe(key) {
  const url = new URL(linkFor(key));
  url.searchParams.set("client_reference_id", state.user.id);
  if (state.user.email) url.searchParams.set("locked_prefilled_email", state.user.email);
  location.href = url.toString();
}

function handleBuy(e) {
  e.preventDefault();
  const key = e.currentTarget.dataset.pack;
  const b = e.currentTarget; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
  if (state.owned.has(key)) return showOwner(true);
  if (soon(key)) return toast(PACKS[key].name + " is coming soon!");
  if (!state.user) return openLogin(key);
  if (DEMO) { location.href = location.pathname + "?demo=paid&pack=" + key; return; }
  if (!linkFor(key)) return toast(PACKS[key].name + " checkout opens soon.");
  goToStripe(key);
}

function renderLibrary() {
  const lib = $("lib");
  lib.innerHTML = "";
  KEYS.forEach(key => {
    const p = PACKS[key];
    const owned = state.owned.has(key);
    const pending = state.pending === key && !owned;
    const row = document.createElement("div");
    row.className = "lib-row" + (owned ? " owned" : "");
    row.dataset.pack = key;
    const img = document.querySelector("#pack-" + key + " .media img");
    const status = owned ? (soon(key) ? "Early access" : isOwner() ? "Owner" : "Owned") : pending ? "Confirming payment…" : soon(key) ? "Coming soon" : "Not owned";
    row.innerHTML = `<img alt="" src="${img ? img.src : ""}"><div class="meta"><b>${p.name}</b><span>${p.blurb} · <span class="state">${status}</span></span></div>`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.pack = key;
    if (owned && p.extra) {
      const wrap = document.createElement("div");
      wrap.className = "dl2";
      btn.className = "btn accent";
      btn.textContent = "Shader pack";
      btn.onclick = () => download(key, btn);
      const mb = document.createElement("button");
      mb.type = "button"; mb.className = "btn ghost"; mb.textContent = p.extra.label;
      mb.onclick = () => download(key, mb, "extra");
      if (p.extra2) {
        const m2 = document.createElement("button");
        m2.type = "button"; m2.className = "btn ghost"; m2.textContent = p.extra2.label;
        m2.onclick = () => download(key, m2, "extra2");
        setTimeout(() => mb.insertAdjacentElement("afterend", m2), 0);
      }
      wrap.append(btn, mb);
      row.appendChild(wrap);
      lib.appendChild(row);
      return;
    } else if (owned) {
      btn.className = "btn accent";
      btn.textContent = "Download";
      btn.onclick = () => download(key, btn);
    } else if (pending) {
      btn.className = "btn ghost";
      btn.disabled = true;
      btn.innerHTML = '<span class="spin"></span>';
    } else if (soon(key)) {
      btn.className = "btn ghost soon";
      btn.textContent = "Coming soon";
    } else {
      btn.className = "btn ghost";
      btn.innerHTML = BAG + 'Buy <span class="price">$' + p.price + "</span>";
      btn.classList.add("shop");
      btn.onclick = handleBuy;
    }
    row.appendChild(btn);
    lib.appendChild(row);
  });
  $("music-steps").hidden = !state.owned.has("bubble-glass");
  $("texture-steps").hidden = !state.owned.has("lightglass");
  $("owner-sub").textContent = isOwner() ? "Signed in as " + state.user.email + ". Owner account: every pack is unlocked." : state.user ? "Signed in as " + (state.user.email || "you") + ". Download your packs again any time with this account." : "";
}

function showOwner(scroll) {
  $("owner").hidden = false;
  renderLibrary();
  startHelper();
  if (scroll) $("owner").scrollIntoView({ behavior: "smooth" });
}

async function waitForPurchase(key) {
  state.pending = key;
  renderLibrary();
  const start = Date.now();
  while (Date.now() - start < 90000) {
    await sleep(2000);
    const owned = await checkOwned();
    if (owned.has(key)) {
      state.owned = owned;
      state.pending = null;
      render();
      toast("Payment confirmed. Enjoy " + PACKS[key].name + "!");
      return;
    }
  }
  state.pending = null;
  renderLibrary();
  toast("We haven't received your payment yet. Wait a minute and refresh. Make sure you're logged in with the account you paid with." + (CONFIG.CONTACT_EMAIL ? " Still stuck? Email " + CONFIG.CONTACT_EMAIL + "." : ""));
}

async function download(key, btn, part) {
  if (part === "extra2") { part = "extra"; var extraPick = PACKS[key].extra2; }
  const fileName = part === "extra" ? (extraPick || PACKS[key].extra).file : PACKS[key].file;
  const label = btn.textContent;
  if (DEMO) return toast("Demo mode: on your real site this downloads " + fileName + " from private storage.");
  if (LOCAL) {
    if (!vaultKey) return openLogin(null);
    btn.disabled = true; btn.textContent = "Preparing…";
    try {
      const url = URL.createObjectURL(await vaultFile(part === "extra" ? key + "-extra" : key));
      const a = document.createElement("a");
      a.href = url; a.download = fileName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { toast("Download didn't start. Log out, log in again and retry."); }
    btn.disabled = false; btn.textContent = label;
    if (part === "extra") toast("Put " + fileName + " in your resourcepacks folder and turn it on in Resource Packs.");
    return;
  }
  btn.disabled = true;
  btn.textContent = "Preparing…";
  const { data, error } = await sb.storage.from("downloads").createSignedUrl(fileName, 60, { download: true });
  btn.disabled = false;
  btn.textContent = label;
  if (error) { toast("Download didn't start. Refresh and try again."); console.warn(error); return; }
  location.href = data.signedUrl;
  if (part === "extra") setTimeout(() => toast("Put " + fileName + " in your resourcepacks folder (not shaderpacks) and turn it on in Resource Packs."), 800);
}

function thankYou(key) {
  $("ty-name").textContent = PACKS[key].name;
  $("ty").dataset.pack = key;
  return new Promise(resolve => {
    const ty = $("ty"), num = $("ty-num"), prog = $("ty-prog"), ticksG = $("ticks");
    const NT = 30, C = 2 * Math.PI * 44, ticks = [];
    ticksG.innerHTML = "";
    for (let i = 0; i < NT; i++) {
      const a = i / NT * 2 * Math.PI;
      const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
      l.setAttribute("x1", 60 + Math.cos(a) * 52); l.setAttribute("y1", 60 + Math.sin(a) * 52);
      l.setAttribute("x2", 60 + Math.cos(a) * 57); l.setAttribute("y2", 60 + Math.sin(a) * 57);
      l.classList.add("on");
      ticksG.appendChild(l); ticks.push(l);
    }
    prog.style.strokeDasharray = C;
    prog.style.strokeDashoffset = 0;
    ty.hidden = false;
    requestAnimationFrame(() => ty.classList.add("show"));
    const t0 = performance.now();
    let shown = 3;
    num.textContent = "3";
    num.classList.add("pulse");
    function frame(now) {
      const t = Math.min((now - t0) / 3000, 1);
      prog.style.strokeDashoffset = C * t;
      const gone = Math.floor(t * NT);
      ticks.forEach((l, i) => l.classList.toggle("on", i >= gone));
      const sec = Math.max(1, 3 - Math.floor(t * 3));
      if (sec !== shown) { shown = sec; num.textContent = sec; num.classList.remove("pulse"); void num.offsetWidth; num.classList.add("pulse"); }
      if (t < 1) return requestAnimationFrame(frame);
      num.textContent = "✓";
      num.classList.remove("pulse"); void num.offsetWidth; num.classList.add("pulse");
      setTimeout(() => { ty.classList.remove("show"); setTimeout(() => { ty.hidden = true; resolve(); }, 500); }, 350);
    }
    requestAnimationFrame(frame);
  });
}

const L = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
const IRIS = L("https://modrinth.com/mod/iris", "Iris on Modrinth") + " or " + L("https://irisshaders.net/download.html", "irisshaders.net");
const OPTI = L("https://optifine.net/downloads", "optifine.net/downloads");
const contact = () => CONFIG.CONTACT_EMAIL ? `email <a href="mailto:${CONFIG.CONTACT_EMAIL}">${CONFIG.CONTACT_EMAIL}</a>` : "contact Nolan Dev";

const KB = [
  { keys: ["no music", "music not", "music isn", "music doesn", "music won", "can't hear", "cant hear", "no sound", "music work"], a: () =>
    `If the music pack is on but you hear nothing, check <b>Options → Music & Sounds</b>: the <b>Music</b> slider must be above 0% (many players have it off). Also make sure <b>Bubble Glass Music</b> is in the <b>Selected</b> list under Options → Resource Packs. In a world, Minecraft waits a while between songs; set <b>Music Frequency</b> to <b>Constant</b> if you want it to keep playing.` },
  { keys: ["lightglass", "light glass", "ray trac", "raytrac", "rtx", "god ray", "texture pack", "textures", "grooves"], a: () =>
    `<b>Lightglass</b> ($8) is the top pack: ray-traced light and reflections, coloured light from torches and lamps, god rays, new grass and wind-blown rain, plus a Nolan Dev boot animation. It comes as <b>two downloads</b>:<ol><li><b>Lightglass.zip</b> goes in your <b>shaderpacks</b> folder.</li><li><b>Lightglass-Textures.zip</b> (optional) goes in your <b>resourcepacks</b> folder: Options → Resource Packs → Open Pack Folder, drop it in, click it so it moves to Selected, then Done.</li></ol>It starts on the Medium preset. Change it in <b>Shader Pack Settings</b>, and turn on <b>Performance Mode</b> if it lags.` },
  { keys: ["difference", "which pack", "which one should", "which should i buy", "compare", " vs "], a: () =>
    `<b>Lightglass</b> ($8): the most realistic, with ray tracing, god rays and its own texture pack.<br><b>Stormglass</b> ($2): Minecraft that looks like real life.<br><b>Stormglass Max</b> ($4): even more real, with the Milky Way, mist, light rays through clouds, bounce light, motion blur and lens flare.<br><b>Somnia</b> ($3): dreamcore, with eyes in the sky, glitches, heaven and hell.<br><b>Bubble Glass</b>: glossy Frutiger Aero bubbles and blue skies, plus a music pack with 4 original songs.` },
  { keys: ["max", "stormglass max", "worth it", "upgrade"], a: () =>
    `<b>Stormglass Max</b> has everything in Stormglass plus the Milky Way, real twilight colours, high wispy clouds, light rays through the clouds, morning mist, bounce light, motion blur, lens flare and ocean whitecaps. It's heavier on your PC, so turn off Bounce Light first if it lags.` },
  { keys: ["music", "song", "songs", "resource pack", "resourcepack", "sound", "no music", "music pack"], a: () =>
    `Bubble Glass comes with <b>4 original songs</b> in a second download, <b>Bubble-Glass-Music.zip</b>.<ol><li>In Minecraft: <b>Options → Resource Packs → Open Pack Folder</b>.</li><li>Drop the zip in (keep it zipped).</li><li>Click it so it moves to <b>Selected</b>, then <b>Done</b>.</li><li>Turn up <b>Music</b> in Options → Music & Sounds.</li></ol>Minecraft waits a few minutes between songs, so the first one can take a little while.` },
  { keys: ["bubble glass", "bubble", "frutiger", "aero"], a: () =>
    `<b>Bubble Glass</b> ($3) is out now: glossy soap bubbles, a deep blue sky, crystal turquoise water, an aquarium underwater, and its own music pack with 4 original songs. It comes as <b>two downloads</b>: the shader pack goes in your <b>shaderpacks</b> folder, and the music goes in your <b>resourcepacks</b> folder.` },
  { keys: ["password", "forgot", "reset", "log in", "login", "sign in", "account", "can't log", "cant log"], a: () =>
    `Use the <b>Log in</b> button at the top. You can log in with Google, or with your email and password.<br><br>Forgot your password? In the login window, click <b>Forgot password?</b> and we'll email you a reset link.` },
  { keys: ["download", "zip", "get the file", "file", "where is it", "my pack"], a: () =>
    `In your library on this page, press <b>Download</b> next to your pack. Keep the .zip zipped. Minecraft reads it directly.` },
  { keys: ["iris or optifine", "or optifine", "or iris", "which mod", "what mod", "need a mod", "what do i need"], a: () =>
    `Use <b>Iris</b> if you can: it's free, usually gets more FPS, and works with every pack. Get it from ${IRIS}. OptiFine also works.` },
  { keys: ["iris", "sodium", "fabric", "install iris"], a: () =>
    `<b>Installing Iris:</b><ol><li>Go to ${IRIS} and download the installer for your Minecraft version.</li><li>Open it, pick your version and click <b>Install</b>.</li><li>In the Minecraft Launcher, choose the <b>Iris</b> profile and press <b>Play</b>.</li></ol>`, chips: ["Where's the folder?", "Turn it on"] },
  { keys: ["optifine", "opti fine", "optfine", "install optifine"], a: () =>
    `<b>Installing OptiFine:</b><ol><li>Go to ${OPTI} and download the version for your Minecraft.</li><li>Open the .jar and click <b>Install</b>.</li><li>Pick the <b>OptiFine</b> profile in the launcher and press <b>Play</b>.</li></ol>` },
  { keys: ["install", "how do i use", "set up", "setup", "how to use", "put it in", "add it", "instal", "start"], a: () =>
    `Here's the whole thing:<ol><li>Download your pack's .zip from your library.</li><li>Install Iris from ${IRIS} (recommended) or OptiFine from ${OPTI}.</li><li>Launch Minecraft once with that profile.</li><li>Go to <b>Options → Video Settings → Shader Packs → Open Shader Pack Folder</b> and drop the zip in.</li><li>Click your pack, then <b>Apply</b>.</li></ol>`, chips: ["Install Iris", "Install OptiFine", "Where's the folder?"] },
  { keys: ["folder", "shaderpacks", "where do i put", "appdata", "find", "where", "location"], a: () =>
    `Easiest: in game, go to <b>Options → Video Settings → Shader Packs</b> and click <b>Open Shader Pack Folder</b>.<br><br>Or:<ul><li><b>Windows:</b> press Win + R, paste <code>%appdata%\\.minecraft\\shaderpacks</code></li><li><b>Mac:</b> Finder → Go → Go to Folder, paste <code>~/Library/Application Support/minecraft/shaderpacks</code></li><li><b>Linux:</b> <code>~/.minecraft/shaderpacks</code></li></ul>` },
  { keys: ["turn on", "enable", "select", "activate", "apply", "not showing", "not in the list", "turn it on"], a: () =>
    `Go to <b>Options → Video Settings → Shader Packs</b>, click your pack and press <b>Apply</b>. Not in the list? Keep it a <b>.zip</b>, put it straight in <b>shaderpacks</b>, and launch the Iris or OptiFine profile.` },
  { keys: ["eye", "eyes", "scary", "creepy", "glitch", "dream strength"], a: () =>
    `In Somnia's settings: <b>Eyes In The Sky</b> controls the eyes (or turns them off), <b>Glitches & VHS</b> controls the glitches, and the <b>Dream Strength</b> slider goes from Nostalgic to Lucid.` },
  { keys: ["lag", "fps", "slow", "laggy", "performance", "stutter", "low end", "laptop"], a: () =>
    `Open <b>Shader Pack Settings</b> and pick a lower preset: <b>Mid-Range PC</b> or <b>Low-End PC</b> (in Lightglass: <b>Low</b> or <b>Medium</b>, or turn on <b>Performance Mode</b>). In Stormglass Max, turning off <b>Bounce Light</b> and <b>Rays Through The Clouds</b> helps a lot. Lowering render distance helps too.` },
  { keys: ["crash", "black screen", "error", "not working", "doesn't work", "broken", "won't load", "bug"], a: () =>
    `Try these:<ol><li>Update your graphics drivers.</li><li>Use <b>OpenGL</b>, not Vulkan.</li><li>Update Iris or OptiFine.</li><li>Pick the <b>Low-End PC</b> preset.</li></ol>Still broken? ${contact()} with your <b>latest.log</b> from <code>.minecraft/logs</code>.` },
  { keys: ["bedrock", "xbox", "playstation", "switch", "phone", "mobile", "pocket", "console", "ipad", "iphone", "android"], a: () =>
    `Sorry, all packs only work on <b>Minecraft: Java Edition</b> on PC, Mac or Linux.` },
  { keys: ["again", "redownload", "lost", "another computer", "new computer", "deleted"], a: () =>
    `Log in here with the <b>same account</b> you bought with and your Download buttons are in your library, any time.` },
  { keys: ["refund", "money back", "support", "contact", "help me", "human", "email"], a: () =>
    `For anything I can't fix, ${contact()}. Include the email you bought with.` },
  { keys: ["hi", "hello", "hey", "yo", "sup"], exact: true, a: () => `Hey! Ask me anything about installing or using your packs.` },
  { keys: ["thanks", "thank you", "ty", "thx", "ok", "okay", "nice"], exact: true, a: () => `You're welcome! Enjoy your pack.` },
];
const START_CHIPS = ["How do I download?", "How do I install it?", "Iris or OptiFine?", "Where's the folder?", "It's laggy", "Which pack should I get?"];

function answer(q) {
  const text = " " + q.toLowerCase().replace(/[^a-z0-9.%\\/' ]+/g, " ").replace(/\s+/g, " ") + " ";
  let best = null, bestScore = 0;
  for (const item of KB) {
    let score = 0;
    for (const k of item.keys) {
      const hit = item.exact ? text.trim() === k || text.includes(" " + k + " ") && text.trim().split(" ").length <= 3 : text.includes(k);
      if (hit) score += k.length > 6 ? 3 : 2;
    }
    if (score > bestScore) { best = item; bestScore = score; }
  }
  if (!best) return { a: `I'm not sure about that one. I know about downloading, installing, settings, logging in and fixing problems. Try one of these, or ${contact()}.`, chips: START_CHIPS };
  return { a: best.a(), chips: best.chips };
}

let helperStarted = false;
function addMsg(html, who) {
  const d = document.createElement("div");
  d.className = "h-msg " + who;
  if (who === "me") d.textContent = html; else d.innerHTML = html;
  $("h-log").appendChild(d);
  $("h-log").scrollTop = $("h-log").scrollHeight;
  return d;
}
function setChips(list) {
  const c = $("h-chips");
  c.innerHTML = "";
  (list || []).forEach(t => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => ask(t); c.appendChild(b); });
}
async function ask(q) {
  q = q.trim();
  if (!q) return;
  addMsg(q, "me");
  setChips([]);
  const typing = addMsg('<span class="typing"><i></i><i></i><i></i></span>', "bot");
  typing.style.padding = "0";
  await sleep(450 + Math.random() * 500);
  typing.remove();
  const r = answer(q);
  addMsg(r.a, "bot");
  setChips(r.chips || START_CHIPS.filter(c => c.toLowerCase() !== q.toLowerCase()).slice(0, 4));
}
function startHelper() {
  if (helperStarted) return;
  helperStarted = true;
  addMsg(`Hi! I'm the Shader Helper. Ask me how to download, install, change settings or fix lag.`, "bot");
  setChips(START_CHIPS);
  $("h-form").addEventListener("submit", e => { e.preventDefault(); const v = $("h-in").value; $("h-in").value = ""; ask(v); });
}

const nav = $("nav");
const onScroll = () => nav.classList.toggle("solid", scrollY > 40);
addEventListener("scroll", onScroll, { passive: true }); onScroll();
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.1 });
document.querySelectorAll(".rv").forEach(el => io.observe(el));

if (matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll(".pack").forEach(card => {
    card.addEventListener("mousemove", e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(1100px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg) translateY(-4px)`;
    });
    card.addEventListener("mouseleave", () => { card.style.transform = ""; });
  });
}

document.querySelectorAll("#tabs button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll("#tabs button").forEach(x => x.classList.toggle("on", x === b));
  document.querySelectorAll(".gallery").forEach(g => { g.hidden = g.dataset.set !== b.dataset.set; g.classList.add("in"); });
  $("gal-head").dataset.pack = b.dataset.set;
}));

const ba = $("ba");
ba.querySelector("input").addEventListener("input", e => ba.style.setProperty("--cut", e.target.value + "%"));

const lb = $("lb"), lbImg = lb.querySelector("img"), lbCap = lb.querySelector(".cap");
let lbSet = [], lbCur = 0;
const lbShow = i => { lbCur = (i + lbSet.length) % lbSet.length; const s = lbSet[lbCur]; lbImg.src = s.querySelector("img").src; lbImg.alt = s.querySelector("img").alt; lbCap.textContent = s.querySelector("figcaption").textContent; };
document.querySelectorAll(".gallery").forEach(g => {
  const shots = [...g.querySelectorAll(".shot")];
  shots.forEach((s, i) => s.addEventListener("click", () => { lbSet = shots; lbShow(i); lb.classList.add("open"); }));
});
lb.querySelector(".x").onclick = () => lb.classList.remove("open");
lb.querySelector(".prev").onclick = e => { e.stopPropagation(); lbShow(lbCur - 1); };
lb.querySelector(".next").onclick = e => { e.stopPropagation(); lbShow(lbCur + 1); };
lb.addEventListener("click", e => { if (e.target === lb) lb.classList.remove("open"); });
addEventListener("keydown", e => {
  if (e.key === "Escape") { lb.classList.remove("open"); if (!$("login").hidden) closeLogin(); if (!$("redeem").hidden) closeModal("redeem"); }
  if (!lb.classList.contains("open")) return;
  if (e.key === "ArrowLeft") lbShow(lbCur - 1);
  if (e.key === "ArrowRight") lbShow(lbCur + 1);
});

function openModal(id) { const m = $(id); m.hidden = false; requestAnimationFrame(() => m.classList.add("show")); }
function closeModal(id) { const m = $(id); m.classList.remove("show"); setTimeout(() => { m.hidden = true; }, 250); }
function ago(iso) {
  const s = Math.max(1, (Date.now() - new Date(iso).getTime()) / 1000);
  const units = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]];
  for (const [u, n] of units) if (s >= n) { const v = Math.floor(s / n); return v + " " + u + (v > 1 ? "s" : "") + " ago"; }
  return "just now";
}
const errText = e => (e && (e.message || e.error_description)) || "Something went wrong. Try again.";
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

const FB_KINDS = { add: "Add something", change: "Change something", improve: "Make it better" };
let fbKind = "add";
function defaultName() {
  const m = (state.user && state.user.user_metadata) || {};
  const n = (m.full_name || m.name || "").trim().split(/\s+/)[0];
  return n ? n.slice(0, 40) : "";
}
function renderFbForm() {
  const u = state.user;
  $("fb-login").hidden = !!u;
  $("fb-fields").hidden = !u;
  if (u && !$("fb-name").value) $("fb-name").value = store.get("nd_fb_name") || defaultName();
}
async function loadFeedback() {
  const list = $("fb-list");
  if (!sb) { list.innerHTML = ""; list.appendChild(el("p", "fb-empty", "Feedback opens soon.")); return; }
  const { data, error } = await sb.from("feedback").select("id,name,kind,message,reply,replied_at,created_at").order("created_at", { ascending: false }).limit(100);
  list.innerHTML = "";
  if (error) { list.appendChild(el("p", "fb-empty", "Couldn't load feedback right now.")); console.warn(error); return; }
  if (!data.length) { list.appendChild(el("p", "fb-empty", "No feedback yet. Be the first!")); return; }
  data.forEach(f => list.appendChild(fbCard(f)));
}
function fbCard(f) {
  const card = el("article", "fb-card");
  const top = el("div", "fb-top");
  top.append(el("span", "fb-tag " + f.kind, FB_KINDS[f.kind] || f.kind), el("b", null, f.name), el("time", null, ago(f.created_at)));
  card.append(top, el("p", "fb-text", f.message));
  if (f.reply) {
    const r = el("div", "fb-reply");
    const rh = el("div", "fb-rhead"); rh.append(el("i", "fb-dev"), el("b", null, "Nolan Dev"), el("time", null, f.replied_at ? ago(f.replied_at) : ""));
    r.append(rh, el("p", "fb-text", f.reply));
    card.appendChild(r);
  }
  if (isOwner() && sb) {
    const box = el("div", "fb-own");
    const ta = el("textarea"); ta.maxLength = 2000; ta.rows = 2; ta.placeholder = f.reply ? "Edit your reply" : "Write a reply (only you can do this)"; ta.value = f.reply || "";
    const row = el("div", "fb-own-row");
    const save = el("button", "btn small accent", f.reply ? "Update reply" : "Reply"); save.type = "button";
    const del = el("button", "btn small ghost", "Delete"); del.type = "button";
    save.onclick = async () => {
      const text = ta.value.trim();
      save.disabled = true;
      const { error } = await sb.from("feedback").update({ reply: text || null, replied_at: text ? new Date().toISOString() : null }).eq("id", f.id);
      save.disabled = false;
      if (error) return toast(errText(error));
      toast(text ? "Reply posted." : "Reply removed."); loadFeedback();
    };
    del.onclick = async () => {
      if (!confirm("Delete this feedback for everyone? This can't be undone.")) return;
      const { error } = await sb.from("feedback").delete().eq("id", f.id);
      if (error) return toast(errText(error));
      toast("Deleted."); loadFeedback();
    };
    row.append(save, del); box.append(ta, row); card.appendChild(box);
  }
  return card;
}
async function postFeedback(e) {
  e.preventDefault();
  const note = $("fb-note"); note.className = "msg";
  if (!state.user) return openLogin(null);
  const name = $("fb-name").value.trim(), message = $("fb-msg").value.trim();
  if (!name) { note.className = "msg err"; return note.textContent = "Add a name to show with your post."; }
  if (message.length < 3) { note.className = "msg err"; return note.textContent = "Write a little more first."; }
  if (!sb) { note.className = "msg err"; return note.textContent = "Feedback opens soon."; }
  const btn = $("fb-send"); btn.disabled = true; note.textContent = "Posting…";
  const { error } = await sb.from("feedback").insert({ name, kind: fbKind, message });
  btn.disabled = false;
  if (error) { note.className = "msg err"; return note.textContent = errText(error); }
  store.set("nd_fb_name", name);
  $("fb-msg").value = ""; $("fb-count").textContent = "0 / 1000";
  note.className = "msg ok"; note.textContent = "Thanks! Your feedback is posted.";
  loadFeedback();
}
function initFeedback() {
  document.querySelectorAll(".fb-kind").forEach(b => b.addEventListener("click", () => {
    fbKind = b.dataset.kind;
    document.querySelectorAll(".fb-kind").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
  }));
  $("fb-msg").addEventListener("input", () => { $("fb-count").textContent = $("fb-msg").value.length + " / 1000"; });
  $("fb-form").addEventListener("submit", postFeedback);
  $("fb-login-btn").addEventListener("click", () => openLogin(null));
  loadFeedback();
}

const KEY_RE = /^ND-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const findKey = s => {
  const t = (s || "").toUpperCase().replace(/%2D/g, "-");
  const m = t.match(/(?:^|[^A-Z0-9])ND[\s\-_.]*([A-Z0-9]{4})[\s\-_.]*([A-Z0-9]{4})[\s\-_.]*([A-Z0-9]{4})(?![A-Z0-9])/);
  return m ? "ND-" + m[1] + "-" + m[2] + "-" + m[3] : null;
};
const cleanKey = s => {
  const found = findKey(s); if (found) return found;
  const raw = (s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith("ND") ? raw.slice(2) : raw;
  return body.length === 12 ? "ND-" + body.slice(0, 4) + "-" + body.slice(4, 8) + "-" + body.slice(8) : (s || "").toUpperCase().trim();
};
let rdCode = null, rdPick = null;
function rdMsg(id, text, kind) { const m = $(id); m.textContent = text || ""; m.className = "msg" + (kind ? " " + kind : ""); }
function openRedeem(code, auto) {
  $("rd-step1").hidden = false; $("rd-step2").hidden = true;
  $("rd-code").value = code ? cleanKey(code) : "";
  rdMsg("rd-msg", "");
  openModal("redeem");
  if (auto && code && state.user) checkKey();
  else setTimeout(() => $("rd-code").focus(), 50);
}
function setupKeyPaste() {
  const inp = $("rd-code");
  inp.addEventListener("paste", e => {
    const text = (e.clipboardData || window.clipboardData) ? (e.clipboardData || window.clipboardData).getData("text") : "";
    const k = findKey(text);
    if (k) { e.preventDefault(); inp.value = k; rdMsg("rd-msg", ""); }
  });
  inp.addEventListener("input", () => { const k = findKey(inp.value); if (k && inp.value !== k) inp.value = k; });
  $("rd-paste").addEventListener("click", async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error("no clipboard");
      const text = await navigator.clipboard.readText();
      const k = findKey(text);
      if (k) { inp.value = k; rdMsg("rd-msg", "Key pasted. Press Redeem key.", "ok"); }
      else if (text && text.trim()) { inp.value = text.trim().slice(0, 300); rdMsg("rd-msg", "That doesn't look like a key. Keys look like ND-XXXX-XXXX-XXXX.", "err"); }
      else rdMsg("rd-msg", "Your clipboard is empty. Copy the key first.", "err");
    } catch (err) {
      inp.focus();
      rdMsg("rd-msg", /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ? "Press and hold in the box, then tap Paste." : "Click in the box and press Ctrl+V (or Cmd+V on a Mac).", "");
    }
  });
}
async function checkKey(e) {
  if (e) e.preventDefault();
  const code = cleanKey($("rd-code").value);
  $("rd-code").value = code;
  if (!KEY_RE.test(code)) return rdMsg("rd-msg", "Keys look like ND-XXXX-XXXX-XXXX.", "err");
  if (!state.user) {
    store.set("nd_after_login", "key:" + code);
    closeModal("redeem");
    openLogin(null);
    $("login-why").innerHTML = "Log in first to redeem your creator key. Your pack is saved to your account.";
    return;
  }
  if (!sb) return rdMsg("rd-msg", "Keys open soon.", "err");
  const btn = $("rd-check"); btn.disabled = true; rdMsg("rd-msg", "Checking…");
  const { data, error } = await sb.rpc("check_creator_key", { p_code: code });
  btn.disabled = false;
  if (error) return rdMsg("rd-msg", errText(error), "err");
  if (data === "invalid") return rdMsg("rd-msg", "That key doesn't exist. Check it for typos.", "err");
  if (data === "used") return rdMsg("rd-msg", "This key has already been used.", "err");
  if (data !== "ok") return rdMsg("rd-msg", "Log in first.", "err");
  rdCode = code; showPicks();
}
function showPicks() {
  rdPick = null;
  const box = $("rd-picks"); box.innerHTML = "";
  KEYS.forEach(key => {
    const p = PACKS[key], owned = state.owned.has(key);
    const b = el("button", "rd-pick"); b.type = "button"; b.dataset.pack = key; b.disabled = owned || soon(key);
    const img = document.querySelector("#pack-" + key + " .media img");
    if (img) { const i = el("img"); i.src = img.src; i.alt = ""; b.appendChild(i); }
    const t = el("span"); t.append(el("b", null, p.name), el("small", null, owned ? "You already own this" : p.blurb));
    b.appendChild(t);
    b.onclick = () => {
      rdPick = key;
      box.querySelectorAll(".rd-pick").forEach(x => x.classList.toggle("on", x === b));
      $("rd-confirm").disabled = false;
      $("rd-confirm").textContent = "Unlock " + p.name;
      $("rd-confirm").dataset.pack = key;
    };
    box.appendChild(b);
  });
  $("rd-confirm").disabled = true; $("rd-confirm").textContent = "Choose a pack";
  rdMsg("rd-msg2", "");
  $("rd-step1").hidden = true; $("rd-step2").hidden = false;
}
async function confirmPick() {
  if (!rdPick || !rdCode) return;
  const btn = $("rd-confirm"); btn.disabled = true; rdMsg("rd-msg2", "Unlocking…");
  const { error } = await sb.rpc("redeem_creator_key", { p_code: rdCode, p_product: rdPick });
  if (error) { btn.disabled = false; return rdMsg("rd-msg2", errText(error), "err"); }
  const name = PACKS[rdPick].name;
  rdCode = null; rdPick = null;
  closeModal("redeem");
  await refresh();
  showOwner(true);
  toast(name + " is unlocked! Your download is ready below.");
}

const KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newKey() {
  const r = crypto.getRandomValues(new Uint8Array(12));
  const s = Array.from(r, n => KEY_CHARS[n % 32]).join("");
  return "ND-" + s.slice(0, 4) + "-" + s.slice(4, 8) + "-" + s.slice(8);
}
const keyLink = code => location.origin + location.pathname + "?key=" + code;
async function copyText(text, what) {
  try { await navigator.clipboard.writeText(text); toast(what + " copied."); }
  catch (e) { prompt("Copy this:", text); }
}
async function loadKeys() {
  const panel = $("keys-panel");
  panel.hidden = !(isOwner() && sb);
  if (panel.hidden) return;
  const list = $("keys-list");
  const { data, error } = await sb.from("creator_keys").select("code,note,created_at,redeemed_at,redeemed_email,product").order("created_at", { ascending: false });
  list.innerHTML = "";
  if (error) { list.appendChild(el("p", "keys-empty", "Couldn't load keys. Did you run the feedback-and-keys SQL in Supabase?")); console.warn(error); return; }
  const unused = data.filter(k => !k.redeemed_at).length;
  $("keys-count").textContent = data.length ? unused + " unused · " + (data.length - unused) + " used" : "";
  if (!data.length) { list.appendChild(el("p", "keys-empty", "No keys yet. Make one above.")); return; }
  data.forEach(k => {
    const row = el("div", "key-row" + (k.redeemed_at ? " used" : ""));
    const info = el("div", "key-info");
    info.append(el("code", null, k.code));
    info.append(el("small", null, (k.note ? k.note + " · " : "") + (k.redeemed_at
      ? "Used by " + (k.redeemed_email || "someone") + " for " + (PACKS[k.product] ? PACKS[k.product].name : k.product) + ", " + ago(k.redeemed_at)
      : "Unused · made " + ago(k.created_at))));
    row.appendChild(info);
    if (!k.redeemed_at) {
      const acts = el("div", "key-acts");
      const cl = el("button", "btn small accent", "Copy link"); cl.type = "button"; cl.onclick = () => copyText(keyLink(k.code), "Key link");
      const cc = el("button", "btn small ghost", "Copy key"); cc.type = "button"; cc.onclick = () => copyText(k.code, "Key");
      const del = el("button", "btn small ghost", "Delete"); del.type = "button";
      del.onclick = async () => {
        if (!confirm("Delete key " + k.code + "? It will stop working.")) return;
        const { error } = await sb.from("creator_keys").delete().eq("code", k.code);
        if (error) return toast(errText(error));
        loadKeys();
      };
      acts.append(cl, cc, del); row.appendChild(acts);
    }
    list.appendChild(row);
  });
}
async function makeKeys(e) {
  e.preventDefault();
  if (!isOwner() || !sb) return;
  const n = Math.min(10, Math.max(1, parseInt($("keys-n").value, 10) || 1));
  const note = $("keys-note").value.trim().slice(0, 80) || null;
  const rows = Array.from({ length: n }, () => ({ code: newKey(), note }));
  const btn = $("keys-make"); btn.disabled = true;
  const { error } = await sb.from("creator_keys").insert(rows);
  btn.disabled = false;
  if (error) return toast(errText(error));
  $("keys-note").value = "";
  toast(n === 1 ? "Key made. Copy the link and send it to your creator." : n + " keys made.");
  loadKeys();
}
function initKeys() {
  $("rd-form").addEventListener("submit", checkKey);
  $("rd-x").addEventListener("click", () => closeModal("redeem"));
  $("redeem").addEventListener("click", e => { if (e.target === $("redeem")) closeModal("redeem"); });
  $("rd-back").addEventListener("click", () => { $("rd-step2").hidden = true; $("rd-step1").hidden = false; });
  $("rd-confirm").addEventListener("click", confirmPick);
  document.querySelectorAll("[data-redeem]").forEach(b => b.addEventListener("click", e => { e.preventDefault(); openRedeem(); }));
  setupKeyPaste();
  $("keys-form").addEventListener("submit", makeKeys);
}

async function refresh() {
  state.owned = state.user ? await checkOwned() : new Set();
  render();
  if (state.owned.size) showOwner(false); else if (!state.pending) $("owner").hidden = true;
  renderFbForm(); loadFeedback(); loadKeys();
}

async function init() {
  $("google-btn").innerHTML = GOOGLE + " Continue with Google";
  if (LOCAL) ["google-btn", "mode-btn", "forgot-btn"].forEach(id => $(id).remove());
  if (LOCAL) document.querySelector("#login .or").remove();


  document.addEventListener("gesturestart", e => e.preventDefault());
  document.addEventListener("dblclick", e => { if (!e.target.closest("input, textarea")) e.preventDefault(); }, { passive: false });
  let lastTap = 0;
  document.addEventListener("touchend", e => {
    const now = Date.now();
    if (now - lastTap < 350 && !e.target.closest("input, textarea, a, button")) e.preventDefault();
    lastTap = now;
  }, { passive: false });
  document.querySelectorAll(".buy").forEach(b => b.addEventListener("click", handleBuy));
  $("login-btn").addEventListener("click", () => openLogin(null));
  $("login-x").addEventListener("click", closeLogin);
  $("login").addEventListener("click", e => { if (e.target === $("login")) closeLogin(); });
  if ($("google-btn")) $("google-btn").addEventListener("click", googleLogin);
  $("login-form").addEventListener("submit", submitLogin);
  if ($("mode-btn")) $("mode-btn").addEventListener("click", () => setMode(state.mode === "login" ? "signup" : "login"));
  if ($("forgot-btn")) $("forgot-btn").addEventListener("click", () => setMode("forgot"));
  $("newpw-form").addEventListener("submit", saveNewPassword);
  $("logout-btn").addEventListener("click", logout);
  $("nav-owned").addEventListener("click", e => { e.preventDefault(); showOwner(true); });
  initFeedback();
  initKeys();

  let paidKey = params.get("paid");
  if (DEMO === "paid") paidKey = params.get("pack") || "stormglass";
  if (paidKey !== null && !PACKS[paidKey]) paidKey = "stormglass";

  if (LOCAL && !DEMO) state.user = await loadOwnerSession();
  if (DEMO) {
    $("demo-pill").hidden = false;
    if (DEMO !== "guest") state.user = { id: "demo", email: DEMO === "owner" ? CONFIG.OWNER_EMAIL : "you@example.com" };
    if (DEMO === "paid") demoPaid = { key: paidKey, at: Date.now() + 5500 };
  } else if (sb) {
    const { data } = await sb.auth.getSession();
    state.user = data.session ? data.session.user : null;
    sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        $("newpw").hidden = false;
        requestAnimationFrame(() => $("newpw").classList.add("show"));
      }
      const before = state.user && state.user.id;
      state.user = session ? session.user : null;
      if ((state.user && state.user.id) !== before) refresh().then(() => { if (state.user) afterLogin(); });
    });
  }
  if (params.has("paid")) history.replaceState(null, "", location.pathname + location.hash);

  state.owned = await checkOwned();
  render();
  renderFbForm(); loadKeys();
  if (isOwner()) loadFeedback();

  const linkKey = params.get("key");
  if (linkKey) {
    history.replaceState(null, "", location.pathname + location.hash);
    openRedeem(linkKey, true);
    if (!state.user) checkKey();
    return;
  }

  if (paidKey) {
    if (!state.user) { toast("Log in with the account you paid with to get your download."); openLogin(null); return; }
    await thankYou(paidKey);
    showOwner(true);
    if (!state.owned.has(paidKey)) waitForPurchase(paidKey);
  } else if (state.owned.size) {
    showOwner(false);
  }
  if (state.user && !paidKey) afterLogin();
}
init();

function openLegal() {
  const id = location.hash.slice(1);
  if (id === "privacy" || id === "terms") { const d = document.getElementById(id); if (d) { d.open = true; d.scrollIntoView({ block: "start" }); } }
}
window.addEventListener("hashchange", openLegal);
window.addEventListener("load", openLegal);
