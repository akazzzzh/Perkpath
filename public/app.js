import { readProfile, profileWriter, userProfileKey } from "./profile.js";
import { normalizeQuestion } from "./query.js";
import { showTour } from "./tour.js";
import { startAuth, mountLogin, clearPending } from "./auth.js";
import { benefitTerms } from "./benefit-terms.js";
import { estimate, ruleFor, rules } from "./benefits.js";
import { configure, localize, t, tamilName, tamilShop } from "./i18n.js";
import {
  friendlyBenefit,
  merchantConversation,
  benefitReply,
  conversation,
  nextChoices,
  tamilChoice,
} from "./conversation.js";
import { animateComposer, detectLanguage, localReply, merchantReply } from "./chat.js";
import { initial, core, categories, category } from "./catalog.js";
import { drawMap } from "./map.js";
const $ = (q, p = document) => p?.querySelector(q),
  $$ = (q, p = document) => [...(p?.querySelectorAll(q) || [])];
const root = $("#root"),
  html = (q, v, p = root) => {
    let n = $(q, p);
    if (n) n.innerHTML = v;
  },
  txt = (q, v, p = root) => {
    let n = $(q, p);
    if (n) n.textContent = v;
  },
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
// Display spelling only. Keep the saved profile name and identity unchanged.
const displayName = (name) => name && s.lang === "ta" ? tamilName(name) : name;
const brandReply = (text) => text?.replace(/\bperkpath\b/gi, "Perkpath");
const redact = (s) =>
  String(s)
    .replace(
      /(?:\d[ -]*){6,}|[\w.+-]+@[\w.-]+|\b[A-Z]{5}\d{4}[A-Z]\b|\b(?:cvv|otp|pin|password)\s*[:=]?\s*\d+/gi,
      "[removed]",
    )
    .trim();
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\u0b80-\u0bff]/g, ""),
  matches = (s, q) =>
    q
      .toLowerCase()
      .split(/ +/)
      .every((w) => norm(s).includes(norm(w)));
const date = (off = 0) =>
    new Date(Date.now() + off * 86400000 + 19800000).toISOString().slice(0, 10),
  plus = (d, n) =>
    new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10),
  fmt = (d) =>
    new Date(d).toLocaleDateString(s.lang === "ta" ? "ta-IN" : "en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    }),
  money = (n) =>
    "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const post = async (url, data = {}) => {
  let r = await fetch("/api/" + url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  let j = await r.json();
  if (!r.ok) throw Error(j.error);
  return j;
};
const get = async (u) => (await fetch(u)).json();
const [views, geo, directory, auth] = await Promise.all(
  ["views.json", "places.json", "directory.json", "api/session"].map(get),
);
const pages = [
  "Main MainExam MainTrip MainAirport Ask AskFood Reserved Reserved AskTamil Redacted AskUnsure Cleared",
  "Nearby NearbyOffer NearbyFilters Offer Perks PerkDetail PerkLounge PerkTerms Compare",
  "Reserved Reserved Reserved Reserved Reserved",
  "Wallet CardDetail CardRemove AddCard AddCardDigits AddCardFound AddCardMissing Saved Alerts Search",
  "SignIn SignInCode Mismatch SetupLanguage SetupCards SetupPlace SetupTaste SetupDone",
  "SettingsProfile SettingsLanguage SettingsTaste SettingsPlace SettingsAlerts SettingsLook SettingsAccess SettingsPrivacy SettingsSecurity SettingsAbout DeleteAccount Help ReportIssue",
  "EmptyToday EmptyWallet Reserved EmptySaved EmptyAlerts Loading Offline Failed Missing NoMatches NoLocation",
  "SignIn SetupLanguage SetupCards SetupTaste SetupDone Main Ask AskFood Reserved Reserved AskTamil Nearby NearbyOffer NearbyFilters Offer Perks PerkDetail Compare Reserved Reserved Reserved Reserved Wallet CardDetail AddCard AddCardDigits Saved Alerts Search Menu SettingsLanguage SettingsLook SettingsPrivacy EmptyToday Cleared",
  "Main Reserved Nearby Perks PerkDetail Reserved Wallet SettingsLook Main Ask Nearby",
].map((a) => a.split(" ").map((name) => (name === "Reserved" ? null : name)));
// Preview starts a deliberate walkthrough without resetting any profile or session.
// Preserve Supabase callbacks and regular deep links on a normal launch.
const launchURL = new URL(location.href);
const previewStart =
  !launchURL.searchParams.has("code") &&
  !launchURL.searchParams.has("error") &&
  !launchURL.hash.startsWith("#error=") &&
  (launchURL.searchParams.get("preview") === "onboarding" ||
    (launchURL.hostname.endsWith("--preview.chatgpt.site") &&
      ["", "#SetupDone"].includes(launchURL.hash)));
const tourRequest = "pp-preview-tour";
if (previewStart) {
  sessionStorage.setItem(tourRequest, "yes");
  history.replaceState(null, "", launchURL.pathname + "#SignIn");
}
const identity = await startAuth(auth.supabase);
const supabase = identity.client;
let user = identity.user,
  account = user?.email || null;
const profileKey = () => (user ? userProfileKey(user.id) : "pp-v1-local");
if (user) clearPending();
function loadProfile() {
  const saved = user ? readProfile(localStorage, user) : JSON.parse(localStorage.getItem(profileKey()) || "null");
  const profile = saved ? {...fresh(!user), ...saved, cfg:{...fresh(!user).cfg,...saved.cfg}} : fresh(!user);
  profile.hasCompletedSetup ??= !!(user?.user_metadata?.perkpath_onboarded || localStorage.getItem("pp-onboarded-"+(user?.id||"guest")));
  profile.hasCompletedTour ??= !!profile.tourSeen;
  profile.tourSeen = profile.hasCompletedTour;
  if (user) {
    const meta = user.user_metadata || {};
    profile.name ||= String(
      meta.full_name || meta.name || user.email?.split("@")[0] || "Member",
    )
      .trim()
      .slice(0, 50);
    profile.nick ||= profile.name.split(" ")[0];
    profile.email = user.email;
  } else if (!saved) {
    profile.name = "";
    profile.nick = "";
  }
  if (!user && !profile.nameEntered && (profile.name === "Kavya Raman" || (!profile.name && profile.nick === "Kavya"))) {
    profile.name = profile.nick = "";
  }
  try { const appearance = JSON.parse(localStorage.getItem("pp-appearance") || "null"); if (!saved && appearance) Object.assign(profile.cfg,appearance); } catch {}
  return profile;
}
const dev = matchMedia("(prefers-color-scheme: dark)"),
  mobile = matchMedia("(max-width:760px)");
function fresh(demo = true) {
  return {
    demo,
    name: "",
    nick: "",
    cards: demo ? ["student", "wow", "signature"] : [],
    custom: [],
    extra: [],
    saved: [],
    purchases: [],

    cfg: {
      ctx: "near",
      ts: "m",
      theme: "light",
      fd2: false,
      ea: true,
      loc: "home",
      ul: false,
      rad: "c",
      ds: "c",
      area: geo.areas.findIndex((a) => a[0] === "Velachery"),
      ap: true,
      sem: false,
      lang: "en",
      al: "en",
      l: "en",
      tt: "15",
      an: "m",
      on: false,
    },
    inactive: {},
    names: {},
    reports: [],
  };
}
let state = loadProfile(),
  s = state.cfg;
let filters = {},
  gps = null,
  watch = null,
  route,
  id,
  app,
  view,
  chat = [],
  map,
  expiry,
  warning,
  previous = "Main",
  disposeLogin;

let offerDraft;
let cardList = [
  ...initial,
  ...directory.map(([id, name, url, info], i) => ({
    id,
    name,
    url,
    info,
    type: "Credit",
    art: i % 4,
  })),
];

const cards = () => [
    ...cardList.filter((c) => state.demo || c.id !== "signature"),
    ...state.custom,
  ],
  card = (i) => cards().find((c) => c.id === i),
  wallet = () => state.cards.map(card).filter(Boolean);
const perks = () => [
  ...core,
  ...cardList
    .filter((c) => c.info)
    .map((c) => ({
      id: "dir" + c.id,
      card: c.id,
      cat: category(c.info) || "shopping",
      title: c.name,
      short: c.info,
      terms: c.info,
    })),
  ...state.extra.map((p) =>
    p.cat === "cover" ? { ...p, cat: "shopping" } : p,
  ),
];
const myPerks = (cid) =>
  perks().filter(
    (p) =>
      (cid ? p.card === cid : state.cards.includes(p.card)) &&
      (!p.sample || state.demo),
  );
const visibleSaved = () =>
  state.saved.filter((x) => !(x.kind === "p" && x.key === "cover"));
const perk = (i) => perks().find((p) => p.id === i);
const cloudProfile = supabase ? profileWriter(supabase, () => user, () => toast(s.lang === "ta" ? "மாற்றங்கள் இந்தச் சாதனத்தில் சேமிக்கப்பட்டன. இணையச் சேமிப்பை மீண்டும் முயலவும்." : "Changes saved on this device. Cloud sync failed. Try again when connected.")) : null;
const sync = () => {
  try {
    state.updatedAt = Date.now();
    localStorage.setItem("pp-appearance", JSON.stringify({theme:s.theme,fd2:s.fd2}));
    localStorage.setItem(profileKey(), JSON.stringify(state));
    if (user) cloudProfile?.save(user.id, state);
    return true;
  } catch {
    toast("Device storage is full. Changes could not be saved.");
  }
};
function reset(demo) {
  const pref = {
    ts: s.ts,
    area: s.area,
    theme: s.theme,
    fd2: s.fd2,
    lang: s.lang,
    al: s.al,
    l: s.l,
  };
  const tourSeen = state.tourSeen;
  state = fresh(demo);
  state.tourSeen = tourSeen;
  s = state.cfg;
  Object.assign(s, pref);
  chat = [];
  gps = null;
  pin = null;
  geoMsg = "";
  stopWatch();
  filters = {};
  sync();
}
const art = [
  "8423dd83e63b09",
  "20ab6d5bc7139b",
  "664abef26ad934",
  "a3a56cb3a92dab",
];
const pictures = {
  dining: "fd09b31668a0b5",

  lounge: "4c1064f0e32113",
  forex: "b54be188206660",
  fuel: "41dde71f0a8d54",
  groceries: "06cb6980056df5",
  books: "adb8591c7912ff",
  movies: "b0cd75592d8855",
  travel: "14d409c988e89f",
  health: "9969d35bdb096d",
  shopping: "06cb6980056df5",
};
const asset = (id) => "assets/" + id + ".svg";
const template = (k) => {
  const t = document.createElement("template");
  t.innerHTML = views[k][0];
  return t.content;
};
const icons = {},
  iconsrc = template("2_0");
for (let [i, n] of $$(".list .ic", iconsrc).entries())
  icons[
    [
      "dining",
      "movies",
      "health",
      "books",
      "fuel",
      "dining2",
      "groceries",
      "dining3",
    ][i]
  ] = n.outerHTML;
for (let [i, n] of $$(".grid2 .ic", template("1_0")).entries())
  if (i >= 5) icons[["lounge", "forex"][i - 5]] = n.outerHTML;
const icon = (k) => icons[k] || icons.groceries;
const btn = (title, action, cls = "b") =>
  '<button type="button" class="' +
  cls +
  '" data-do="' +
  esc(action) +
  '">' +
  esc(title) +
  "</button>";
const link = (label, path, cls = "b") =>
  '<a class="' + cls + '" href="#' + esc(path) + '">' + esc(label) + "</a>";
const row = (title, sub, to, ic, tag = "") =>
  '<a class="li" href="#' +
  esc(to) +
  '">' +
  icon(ic) +
  '<span class="g"><h3>' +
  esc(title) +
  '</h3><p class="sm t2">' +
  esc(sub) +
  "</p></span>" +
  (tag ? '<span class="tag">' + esc(tag) + "</span>" : "") +
  "</a>";
const pc = (c) =>
  '<div class="pc" translate="no" lang="en"><img src="' +
  asset(art[c.art]) +
  '" alt=""><div><b>' +
  esc(c.name) +
  "</b><span>" +
  esc(c.type) +
  "</span></div></div>";
const source = (c) =>
  c?.url
    ? '<a class="lk" target="_blank" rel="noopener" href="' +
      esc(c.url) +
      '">' +
      (c.id === "isic" ? "ISIC partner directory" : "Open issuer’s page") +
      " ↗</a>"
    : "";
function toast(msg) {
  $(".toast")?.remove();
  let n = document.createElement("div");
  n.className = "toast";
  n.setAttribute("role", "status");
  n.textContent = s.lang === "ta" ? t(msg) : msg;
  document.body.append(n);
  setTimeout(() => n.remove(), 4200);
}
function dialog(title, body) {
  $("dialog")?.remove();
  let d = document.createElement("dialog");
  d.className = "modal col";
  d.innerHTML =
    '<header class="row"><h2 class="g">' +
    esc(title) +
    "</h2>" +
    btn("×", "close", "b q i") +
    "</header>" +
    body;
  app.append(d);
  d.showModal();
  d.onclose = () => d.remove();
  return d;
}
const confirmAction = (msg, doIt) => {
  let d = dialog(
    "Are you sure?",
    "<p>" +
      esc(msg) +
      '</p><div class="row">' +
      btn("Cancel", "close") +
      btn("Confirm", "confirmAction", "b p") +
      "</div>",
  );
  $("[data-do=confirmAction]", d).onclick = () => {
    d.close();
    doIt();
  };
};
function go(p) {
  if (location.hash === "#" + p) render();
  else location.hash = p;
}
function handle(el, fn) {
  if (!el) return;
  el.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    fn(e);
  };
}
function named(name, fn, p = app) {
  for (const n of $$("button,a", p))
    if (n.textContent.trim() === name || n.getAttribute("aria-label") === name)
      handle(n, fn);
}
function anchor(q, to, p = app) {
  let a = $(q, p);
  if (a) a.href = "#" + to;
}
function viewKey(page) {
  let dark = theme() === "dark",
    i = pages[8].indexOf(page, mobile.matches ? 8 : 0);
  if (dark && i >= 0 && i >= 8 === mobile.matches) return "9_" + i;
  if ((mobile.matches && pages[7].includes(page)) || page === "Menu")
    return "8_" + pages[7].indexOf(page);
  for (let j = 0; j < 7; j++)
    if (pages[j].includes(page)) return j + 1 + "_" + pages[j].indexOf(page);
  return "7_8";
}
function theme() {
  return s.fd2 ? (dev.matches ? "dark" : "light") : s.theme;
}
let setupLocation = null;
const setupSteps = ["SetupLanguage", "SetupCards", "SetupPlace", "SetupTaste"];
function refresh() {
  const [, defaults, conds] = views[view],
    v = { ...defaults, ...s, ...filters, theme: theme() };
  if (route === "SetupPlace") v.loc = setupLocation;
  for (const [key, val] of Object.entries(v))
    if (typeof val === "string") v[key + "_" + val] = true;
  for (const [k, list] of Object.entries(conds)) v[k] = list.some((x) => v[x]);
  for (let n of $$("sc-if")) n.hidden = !v[n.getAttribute("value")];
  for (let a of ["pressed", "checked"])
    for (let n of $$("[data-aria-" + a + "]"))
      n.setAttribute("aria-" + a, !!v[n.getAttribute("data-aria-" + a)]);
  document.documentElement.dataset.size = s.ts || "m";
  app.dataset.theme = theme();
  app.classList.toggle("plain", s.ea === false);
  app.classList.toggle("compact", s.ld === "k");
  app.classList.toggle("contrast", !!s.hc);
  app.classList.toggle("still", !!s.rm2);
  document.documentElement.style.background =
    theme() === "dark" ? "#0f070a" : "#efebed";
}
const localKeys = [
  "nf",
  "cf",
  "sf",
  "pf",
  "af",
  "why",
  "pl",
  "rm",
  "tm",
  "ms",
  "bo",
  "vg",
  "on",
  "cs1",
  "cs2",
];
function setControl(k, val) {
  let o = localKeys.includes(k) ? filters : s;
  o[k] = val;
  if (k === "theme") s.fd2 = false;
  if (k === "lang" || k === "al" || k === "l") {
    s.lang = s.al = val === "ta" ? "ta" : "en";
    s.l = val;
  }
  if (k === "rad" || k === "ds") s.rad = s.ds = val;
  if (k === "loc") {
    if (val === "off") s.loc = val = "none";
    if (val === "none") { s.locationChosen = true; delete s.area; pin = null; gps = null; }
    if (route === "SetupPlace") setupLocation = val;
    s.ul = val === "live";
    if (val === "home") areasDialog();
  }
  if (k === "ul") s.loc = val ? "live" : "home";
  if (["ul", "loc"].includes(k)) {
    if (s.ul) startWatch();
    else {
      stopWatch();
      gps = null;
      geoMsg = "";
    }
  }
  if (k === "tt") expireChat();
  if (k === "ctx") s.alt = 0;
  if (k === "sem") s.ctx = val ? "home" : "near";
  if (k === "fd") s.food = val;
  if (k === "bg") s.bud = val;
  if (/^x\d$/.test(k)) s[k.replace("x", "i")] = val;
  if (/^i\d$/.test(k)) s[k.replace("i", "x")] = val;
  if (k === "food") s.fd = val;
  if (k === "bud") s.bg = val;
  if (k === "cs1") state.inactive[id] = !val;
  if (k === "cs2") (state.muted ??= {})[id] = !val;

  sync();
  refresh();
  if (
    [
      "lang",
      "al",
      "ctx",
      "cf",
      "pf",
      "nf",
      "af",
      "sf",
      "theme",
      "fd2",
      "ul",
      "ds",
      "an",
    ].includes(k)
  )
    render(true);
  if (route === "NearbyFilters") filterCount();
  if (k === "l" || (route === "SetupPlace" && k === "loc")) render(true);
}
function clickControl(n) {
  let [, k, ...rest] = n.dataset.act.split("_");
  if (n.dataset.act.startsWith("t_")) {
    k = n.dataset.act.slice(2);
    setControl(
      k,
      n.getAttribute("aria-checked") !== "true" &&
        n.getAttribute("aria-pressed") !== "true",
    );
  } else setControl(k, rest.join("_"));
}
let tourStep = null,
  disposeTour;
function render(keep = false) {
  disposeTour?.();
  disposeTour = null;
  const old = route,
    pos = window.scrollY;
  if (map) {
    map.remove();
    map = null;
  }
  disposeLogin?.();
  disposeLogin = null;
  if (old && !keep && !["Search", "ReportIssue"].includes(old))
    previous = old + (id ? "/" + id : "");
  [route, id] = location.hash.slice(1).split("/");
  if (!setupSteps.includes(old)) setupLocation = s.locationChosen && s.loc === "home" && s.area != null ? "home" : s.loc === "none" ? "none" : null;
  if (route !== "Offer" && route !== "ReportIssue") offerDraft = null;
  if (!route && !user && !localStorage.getItem("pp-guest")) route = "SignIn";
  if (
    user &&
    !previewStart &&
    ["SignIn", "SignInCode", "Mismatch"].includes(route)
  ) {
    route = state.hasCompletedSetup ? "Main" : "SetupLanguage";
    history.replaceState(null, "", "#" + route);
  }
  route = route || { n: "Nearby", a: "Ask" }[s.oo] || "Main";
  if (route === "SetupLanguage" && ["SignIn", "SignInCode", "Mismatch"].includes(old) && (user?.user_metadata?.perkpath_onboarded || localStorage.getItem("pp-onboarded-" + (user?.id || "guest")))) { route = "Main"; history.replaceState(null,"","#Main"); }
  id = /^[a-z0-9_-]+$/i.test(id || "") ? id : "";
  if (["MainExam", "MainTrip", "MainAirport"].includes(route)) {
    s.ctx = { MainExam: "exam", MainTrip: "home", MainAirport: "air" }[route];
    route = "Main";
  }
  if (route === "AskVoice" || route === "MAskVoice") {
    route = "Ask";
    history.replaceState(null, "", "#Ask");
  }
  if (
    /^[MD]?(Cover(Add|Item)?|Claim(Done)?|EmptyCover|AskCover)$/.test(route) ||
    (["PerkDetail", "PerkTerms"].includes(route) && id === "cover")
  ) {
    route = route.endsWith("AskCover")
      ? "Ask"
      : route.startsWith("Perk")
        ? "Perks"
        : "Wallet";
    id = "";
    history.replaceState(null, "", "#" + route);
  }
  if (["AskFood", "AskTamil", "AskUnsure"].includes(route)) {
    const question = route === "AskTamil" ? "எத்தனை lounge visits உள்ளன?" : "Where should I eat under ₹400?";
    history.replaceState(null, "", "#Ask");
    route = "Ask";
    ask(question);
    return;
  }
  let page = ["SignInCode", "Mismatch"].includes(route) ? "SignIn" : route;
  if (route === "Main" && !state.cards.length) page = "EmptyToday";
  if (route === "Main" && !navigator.onLine && state.cards.length)
    page = "Offline";
  if (route === "Wallet" && !state.cards.length) page = "EmptyWallet";

  if (route === "Saved" && !visibleSaved().length) page = "EmptySaved";
  if (route === "Alerts" && !alerts().length) page = "EmptyAlerts";
  if (route === "Ask" && chat.length)
    page = chat.at(-1).kind === "AskCover" ? "AskUnsure" : chat.at(-1).kind;
  if (route === "Nearby" && s.loc === "none" && !gps) page = "NoLocation";
  if (route === "PerkDetail" && id === "lounge") page = "PerkLounge";
  if (
    route === "Main" &&
    page === "Main" &&
    !mobile.matches &&
    theme() === "light"
  )
    page =
      { exam: "MainExam", home: "MainTrip", air: "MainAirport" }[s.ctx] || page;
  if (!["Nearby", "NearbyFilters", "NearbyOffer"].includes(route))
    filters.nf = "all";
  if (["Offer", "NearbyOffer"].includes(route) && !geo.shops[id])
    page = "Missing";
  if (["CardDetail", "CardRemove", "AddCardFound"].includes(route) && !card(id))
    page = "Missing";

  view = viewKey(page === "Activity" ? "Saved" : page);
  root.innerHTML = views[view][0].replace(/href="(\w+)\.dc\.html"/g, (_, n) => {
    if (n.startsWith("D") && n !== "DeleteAccount") n = n.slice(1);
    if (n.startsWith("M") && !["Menu", "Main", "Mismatch"].includes(n))
      n = n.slice(1);
    return 'href="#' + n + '"';
  });
  app = $(".app");
  document.title = "Perkpath · " + page.replace(/([a-z])([A-Z])/g, "$1 $2");
  const alias = displayName(state.nick || state.name?.split(" ")[0]) || "Guest",
    full = displayName(state.name) || (user ? "Member" : "Guest account"),
    initials = full
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((x) => x.match(/^.\p{M}*/u)[0])
      .join("")
      .toUpperCase();
  replaceText(app, (t) =>
    t
      .replaceAll("Kavya Raman", full)
      .replaceAll("Kavya", alias)
      .replace(/^KR$/, initials)
      .replaceAll("IIT Madras, third year", "Chennai")
      .replaceAll("IIT Madras", area())
      .replaceAll("Near campus", "Near me")
      .replaceAll("Exam week", "Late night")
      .replaceAll("Going home", "Travelling")
      .replaceAll("Common on campus", "Popular cards")
      .replaceAll("Trips home", "Travel")
      .replaceAll("Exam fees abroad", "International payments")
      .replaceAll("Follow the semester", "Prioritise travel")
      .replaceAll(
        "15 minutes after you leave.",
        s.tt === "n"
          ? "when you close this tab."
          : s.tt + " minutes after inactivity.",
      ),
  );
  if (user) {
    const profile = $('.side a.n[href="#SettingsProfile"]:last-child');
    if (profile) {
      profile.classList.add("signedProfile");
      const info = $("span:last-child", profile);
      if (info) {
        info.textContent = full;
        const email = document.createElement("small");
        email.textContent = account;
        info.append(email);
      }
      profile.insertAdjacentHTML(
        "afterend",
        btn("Sign out", "logout", "n signOut"),
      );
    }
  }
  if (state.photo)
    for (let n of $$(".ic"))
      if (n.textContent === initials)
        n.innerHTML =
          '<img alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover" src="' +
          esc(state.photo) +
          '">';

  if ($(".bar")) {
    let el = $(".bar .seg");
    el?.insertAdjacentHTML(
      "beforebegin",
      '<button class="b i q" data-do="theme" aria-label="Switch theme" title="Switch theme"><svg width="19" height="19" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6">' +
        (theme() === "light"
          ? '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>'
          : '<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>') +
        "</svg></button>",
    );
  }
  for (let n of $$('[aria-label^="Alerts,"]'))
    n.setAttribute("aria-label", "Alerts");
  refresh();
  if (page === "Missing" || view === "7_8") {
    localize(app, s.lang === "ta");
    if (s.lang === "ta")
      document.title = "Perkpath · " + $(".page h1")?.textContent;
    return;
  }
  if (page === "EmptyToday")
    txt("h1+p", "Choose a card by name to see its available benefits.");

  if (["Main", "Search"].includes(route) && $(".hero")) home();
  if (route.startsWith("Nearby")) nearby();
  if (route === "Offer" || (route === "ReportIssue" && $("#bill"))) offer();
  if (["Wallet", "CardRemove"].includes(route) || route.startsWith("AddCard"))
    walletPage();
  if (route === "CardDetail") detail();
  if (route === "Perks") perksPage();
  if (route.startsWith("Perk") && route !== "Perks") perkPage();
  if (route === "Compare") compare();
  if (route === "Search") searchPage();
  if (route === "Saved" && visibleSaved().length) savedPage();
  if (route === "Alerts" && page === "Alerts") alertPage();
  if (route === "Ask") askPage();

  if (
    route.startsWith("Settings") ||
    ["Menu", "DeleteAccount", "Help", "ReportIssue"].includes(route)
  )
    settings();
  if (
    route.startsWith("Sign") ||
    route.startsWith("Setup") ||
    route === "Mismatch"
  )
    signin();
  showActivity();
  animateComposer($("#askbox"), s.rm2, s.lang === "ta");
  for (let n of $$(".composer:has(#askbox)")) {
    let input = $("input", n);
    handle($("a[aria-label=Ask]", n), () => ask(input.value));
    input.onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) ask(input.value);
    };
  }
  for (let n of $$(".qs a,.composer + .scr a"))
    if (!n.hash.includes("Compare"))
      handle(n, () => ask(($("b", n) || n).textContent));
  refresh();
  const greetingHeading = $(".page h1");
  if (greetingHeading && /^Good (morning|afternoon|evening)/i.test(greetingHeading.textContent)) {
    const hour = Number(new Date().toLocaleTimeString("en-GB", {hour:"2-digit",hour12:false,timeZone:"Asia/Kolkata"}));
    const period = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
    const name = (state.nick || state.name?.split(/\s+/)[0] || "").trim();
    const hasName = name && !/^(guest(?: account)?|member|விருந்தினர்(?: கணக்கு)?)$/i.test(name);
    greetingHeading.textContent = "Good " + period + (hasName ? ", " + displayName(name) : "");
  }
  localize(app, s.lang === "ta");
  if (s.lang === "ta")
    document.title =
      "Perkpath · " +
      ($(".page h1")?.textContent ||
        t(page.startsWith("Settings") ? "Settings" : "Main"));
  if (route === "SetupLanguage" && s.lang === "ta") document.title = "Perkpath · மொழி அமைப்பு";
  document.documentElement.lang = s.lang === "ta" ? "ta" : "en";
  if ($(".scrim")) {
    for (let n of $$(".sheet > *:not(.scrim),.side")) n.inert = true;
    $(".modal input,.modal button,.modal a")?.focus({ preventScroll: true });
  }
  window.scrollTo(0, keep ? pos : 0);
  if (route !== "Main") tourStep = null;
  if (route === "Main" && state.hasCompletedSetup && !state.hasCompletedTour && tourStep === null) tourStep = 0;
  if (tourStep !== null && !user && !state.guestNameAsked) {
    const ta = s.lang === "ta";
    const d = dialog(ta ? "உங்களை எப்படி அழைக்கலாம்?" : "What should we call you?",
      '<form class="col" id="guestNameForm"><p>'+(ta ? "சுற்றிப் பார்ப்பதற்கு முன், உங்கள் பெயரைச் சொல்லுங்களேன்!" : "Before we show you around, tell us your name so we can make this feel a little more like you.")+'</p><label for="guestName">'+(ta ? "உங்கள் பெயர்" : "Your name")+'</label><input class="in" id="guestName" autocomplete="given-name" maxlength="50" required><div class="row"><button class="b p" type="submit">'+(ta ? "தொடங்கலாம்" : "Let’s get started")+'</button><button class="b q" id="skipGuestName" type="button">'+(ta ? "இப்போது வேண்டாம்" : "Maybe later")+'</button></div></form>');
    const finish = () => { state.guestNameAsked = true; sync(); d.close(); render(true); };
    $("form",d).onsubmit = e => {e.preventDefault();const name=redact($("#guestName",d).value).trim();if(!name)return;state.nameEntered=true;state.name=name;state.nick=name.split(/\s+/)[0];finish();};
    $("#skipGuestName",d).onclick=finish;
    d.oncancel=e=>{e.preventDefault();finish();};
    $("#guestName",d).focus();
    return;
  }
  if (tourStep !== null) {
    disposeTour = showTour(app, s.lang === "ta", tourStep, (step) => {
      tourStep = step;
      if (step === null) {state.tourSeen = state.hasCompletedTour = true; sync();}
    });
  }
}
function replaceText(node, fn) {
  let w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    let n = w.currentNode;
    if (n.nodeValue.trim() && !n.parentElement?.closest(".thread [lang]"))
      n.nodeValue = fn(n.nodeValue);
  }
}
const { areas, shops } = geo;
configure(areas, directory);
const km = (a, b) => {
  let r = Math.PI / 180;
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin(((b[0] - a[0]) * r) / 2) ** 2 +
          Math.cos(a[0] * r) *
            Math.cos(b[0] * r) *
            Math.sin(((b[1] - a[1]) * r) / 2) ** 2,
      ),
    )
  );
};
let pin = null,
  geoMsg = "",
  maxResults = 12;
function area() {
  return gps ? "Current Location" : pin ? "Map pin" : (areas[s.area]?.[0] || "Choose area");
}
function center() {
  return gps || pin || (areas[s.area] || areas[0]).slice(1);
}
function radius() {
  return { a: 1, b: 3, c: 5, d: 10, e: 60 }[s.rad] || 5;
}
const shopName = (name) => (s.lang === "ta" ? tamilShop(name) : name);
const base = shops.map(
  ([name, y, x, cat, a, hours, veg, oid, group = cat], i) => ({
    i,
    name,
    xy: [y, x],
    group,
    cat,
    local: areas[a][0],
    hours,
    veg,
    oid,
    svg: icon(cat).match(/<svg.*<\/svg>/)?.[0] || "",
  }),
);
let gpsRequest = 0,
  locating = false;
function stopWatch() {
  gpsRequest++;
  locating = false;
  if (watch != null) navigator.geolocation?.clearWatch?.(watch);
  watch = null;
}
function startWatch() {
  stopWatch();
  const request = gpsRequest,
    geo = navigator.geolocation;
  s.ul = true;
  s.loc = "live";
  locating = true;
  geoMsg = "Finding your location… Allow location access when prompted.";
  sync();
  function update() {
    if (!route || $("dialog") || $("input:focus")) return;
    if (["Nearby", "Main", "SetupPlace", "SettingsPlace"].includes(route))
      render(true);
  }
  if (route === "Nearby") update();
  function fail(e) {
    if (request !== gpsRequest) return;
    stopWatch();
    gps = null;
    s.ul = false;
    s.loc = "home";
    if (setupLocation === "live") setupLocation = null;
    geoMsg =
      (e.code === 1
        ? "Location access denied. Allow location for this site in your browser settings, then retry."
        : e.code === 3
          ? "GPS timed out. Try again or choose an area."
          : e.outside
            ? "Outside Chennai. Choose a Chennai neighbourhood."
            : "GPS unavailable. Check device location services or choose an area.") +
      (route === "SetupPlace" ? "" : " Using " + area() + ".");
    sync();
    if (route !== "Nearby") toast(geoMsg);
    update();
  }
  function position({ coords: c }) {
    if (request !== gpsRequest) return;
    const p = [c.latitude, c.longitude];
    if (!p.every(Number.isFinite)) return fail({});
    if (km(p, [13.06, 80.23]) > 63) return fail({ outside: true });
    const changed = locating || !gps || km(p, gps) > 0.025;
    locating = false;
    gps = p;
    pin = null;
    geoMsg =
      "GPS active" +
      (c.accuracy > 0
        ? " · accurate to about " + Math.round(c.accuracy) + " m"
        : "");
    if (s.ap !== false && km(p, areas[0].slice(1)) < 1.6) s.ctx = "air";
    if (changed) update();
    else if ($(".gpsStatus")) txt(".gpsStatus", geoMsg);
  }
  if (!geo?.getCurrentPosition) return fail({});
  const options = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };
  try {
    geo.getCurrentPosition(
      (result) => {
        position(result);
        if (request !== gpsRequest || !geo.watchPosition) return;
        try {
          watch = geo.watchPosition(
            position,
            (e) => {
              if (e.code === 1) fail(e);
              else if (request === gpsRequest) {
                geoMsg = "GPS signal lost. Showing your last location.";
                const status = $(".gpsStatus");
                if (status) status.textContent = geoMsg;
              }
            },
            { ...options, maximumAge: 10000, timeout: 30000 },
          );
        } catch {
          /* The one-time fix is still usable. */
        }
      },
      fail,
      options,
    );
  } catch {
    fail({});
  }
}
function chooseArea(index, xy) {
  s.alt = 0;
  stopWatch();
  gps = null;
  pin = xy || null;
  s.area = index;
  if (route === "SetupPlace") setupLocation = "home";
  s.locationChosen = true;
  s.ul = false;
  s.loc = "home";
  geoMsg = "";
  sync();
  $("dialog")?.close();
  render(true);
}
function areasDialog() {
  let d = dialog(
    "Where should we look?",
    (route === "SetupPlace" ? "" : btn("Use my live location", "gps", "b p")) +
      '<input class="in" placeholder="Search Chennai neighbourhoods" aria-label="Search Chennai neighbourhoods"><div class="list pick"></div>',
  );
  let inp = $("input", d);
  function results() {
    let q = inp.value.trim();
    let hits = areas
      .map(([name], i) => [name, i])
      .filter(([name]) => !q || matches(name, q) || matches(t(name), q))
      .sort(
        ([a], [b]) => Number(norm(b) === norm(q)) - Number(norm(a) === norm(q)),
      )
      .slice(0, route === "SetupPlace" ? areas.length : 30);
    html(
      ".pick",
      hits.map(([name, i]) => btn(name, "area:" + i, "place li")).join("") ||
        (route === "SetupPlace"
          ? "<p>Try another spelling.</p>"
          : "<p>Try another spelling or tap the map.</p>"),
      d,
    );
  }
  inp.oninput = results;
  inp.focus();
  results();
}
function preference(p) {
  let i = [
    "",
    "dining",
    "books",
    "travel",
    "movies",
    "groceries",
    "health",
    "fuel",
    "forex",
    "shopping",
  ].indexOf(p.cat);
  return (
    Number(s["x" + i] === false) +
    2 * Number(p.cat === "dining" && ["v", "e"].includes(s.fd) && !p.veg) +
    Number(p.min > ({ a: 300, b: 800 }[s.bg] || Infinity))
  );
}
function nearbyPlaces(all = false) {
  if (s.loc === "none") return [];
  const c = center(),
    r = radius(),
    chosen = filters.nf || "all",
    list = myPerks().filter(
      (p) => !state.inactive[p.card] && !filters.excluded?.includes(p.card),
    );
  const sample = state.demo && list.some((p) => p.sample);
  const places = [];
  for (let p of base) {
    if (!all && chosen !== "all" && chosen !== p.cat) continue;
    const dist = km(c, p.xy);
    if (!all && r < 60 && dist > r) continue;
    let deal =
      sample &&
      {
        dining: /zaitoon/i.test(p.name)
          ? "dinner"
          : /a2b|ananda bhavan/i.test(p.name)
            ? "tiffin"
            : "",
        movies: /pvr|sathyam|escape cinema/i.test(p.name) ? "movies" : "",
        health: /apollo/i.test(p.name) ? "health" : "",
        books: "books",
        fuel: "fuel",
        groceries: "rewards",
      }[p.cat];
    let match =
      list.find(
        (b) =>
          b.custom &&
          b.nearby &&
          b.cat === p.cat &&
          (!b.merchant || matches(p.name, b.merchant)),
      ) ||
      list.find((b) => b.id === deal) ||
      list.find(
        (b) =>
          !b.sample &&
          b.cat === p.cat &&
          (["live", "market", "petrol", "ixfuel", "sbifuel"].includes(b.id) ||
            (b.id === "bpcl13" && /bharat petroleum|bpcl/i.test(p.name))),
      );
    let min = match?.id === "dinner" ? 501 : match?.id === "ixfuel" ? 400 : 0;
    if (
      !all &&
      ((filters.vg && p.cat === "dining" && !p.veg) ||
        (filters.bo && match?.id !== "movies") ||
        (filters.on && !match) ||
        min > ({ a: 0, b: 500, c: 1000, d: Infinity }[filters.ms] ?? Infinity))
    )
      continue;
    places.push({
      ...p,
      dist,
      priority: preference({ ...p, min }),
      distance:
        dist < 1 ? Math.round(dist * 1000) + " m" : dist.toFixed(1) + " km",
      match,
      min,
    });
  }
  places.sort(
    (a, b) =>
      (!filters.distance &&
        (!!b.match - !!a.match || a.priority - b.priority)) ||
      a.dist - b.dist,
  );
  if (all || chosen !== "all") return places;
  // Keep category-specific views intact. Use the same mix for pins and rows.
  const stations = places.filter((p) => p.cat === "fuel");
  const fuel = new Set();
  // Avoid three pins at the same junction. Keep nearest-first sorting literal.
  if (!filters.distance)
    for (const station of stations) {
      if ([...fuel].every((p) => km(station.xy, p.xy) > Math.min(1.1, r / 3)))
        fuel.add(station);
      if (fuel.size === 3) break;
    }
  for (const station of stations) {
    if (fuel.size === 3) break;
    fuel.add(station);
  }
  const capped = places.filter((p) => p.cat !== "fuel" || fuel.has(p));
  if (filters.distance) return capped;
  const groups = new Map(
    [
      "dining",
      "groceries",
      "cafe",
      "movies",
      "health",
      "books",
      "shopping",
      "fuel",
    ].map((category) => [category, []]),
  );
  for (const point of capped) {
    if (!groups.has(point.group)) groups.set(point.group, []);
    groups.get(point.group).push(point);
  }
  const result = [];
  for (let i = 0; result.length < capped.length; i++) {
    for (const group of groups.values()) {
      const row = group[i];
      if (row) result.push(row);
    }
  }
  return result;
}
function placeRow(p) {
  return (
    '<a class="li" data-category="' +
    p.group +
    '" href="#NearbyOffer/' +
    p.i +
    '">' +
    icon(p.cat) +
    '<span class="g"><h3>' +
    esc(shopName(p.name)) +
    '</h3><p class="sm t2">' +
    esc(p.match?.title || (p.group === "cafe" ? "Café" : categories[p.cat])) +
    '</p><p class="sm t3">' +
    esc(p.local + (p.match ? " · " + card(p.match.card).name : "")) +
    '</p></span><span class="col end"><span class="num">' +
    p.distance +
    '</span><span class="sm t3">' +
    (p.match?.sample ? "Sample" : p.match ? "Check terms" : "Place") +
    "</span></span></a>"
  );
}
function filterCount() {
  txt(".modal .b.p", "Show " + nearbyPlaces().length + " places");
}
function nearby() {
  if (s.loc === "none" && route === "Nearby") {
    html(".page", '<header><h1>Nearby</h1></header><section class="box col"><h2>Choose a location</h2><p>Location is off. Choose an area to explore nearby places, or browse your card benefits.</p>'+btn("Choose area","areas")+link("Browse benefits","Perks")+'</section>');
    return;
  }
  const list = $(".page .list"),
    panel = $(".map")?.closest("section");
  if (!panel || !list) return;
  let active = id ? nearbyPlaces(true).find((p) => p.i === Number(id)) : null;
  let items = nearbyPlaces();
  let head = $(".page header"),
    sort = list.previousElementSibling;
  txt(
    "p",
    items.length +
      " places · " +
      (radius() > 10
        ? "Across Chennai"
        : "within " + radius() + " km of " + area()),
    head,
  );
  head.insertAdjacentHTML(
    "beforeend",
    '<div class="row wrap">' +
      btn(area() + " ▾", "areas", "b") +
      btn(locating ? "Locating…" : gps ? "Live GPS ✓" : "Use GPS", "gps", "b") +
      "</div>",
  );
  $("[data-do=gps]", head).disabled = locating;
  let chips = $('[data-act="set_nf_fuel"]').parentElement;
  chips.insertAdjacentHTML(
    "beforeend",
    '<button class="chip" data-act="set_nf_shopping" data-aria-pressed="nf_shopping">Shopping</button>',
  );
  const section = list.closest("section");
  section.classList.add("results");
  if (active) {
    const p = active,
      b = p.match,
      detail = section.querySelector("img").parentElement;
    $("img", detail).src = asset(pictures[p.cat]);
    txt("h2", shopName(p.name), detail);
    const info = $$("img + div > p", detail);
    info[0].textContent = b
      ? (b.sample ? "Sample · " : "Possible match · ") + b.title
      : categories[p.cat];
    info[1].textContent = p.local + " · " + p.distance + " from " + area();
    list.innerHTML =
      '<div class="li">' +
      icon(p.cat) +
      '<span class="g"><h3>' +
      esc(b ? card(b.card).name : "No verified offer here") +
      '</h3><p class="sm t2">' +
      esc(b?.short || "Check offers with the merchant before paying.") +
      '</p></span></div><div class="li">' +
      icon("lounge") +
      '<span class="g"><h3>' +
      esc(p.hours || "Confirm hours with the venue") +
      '</h3><p class="sm t2">OpenStreetMap · ' +
      esc(p.local) +
      "</p></span></div>";
    const saveEl = $('[aria-label="Save offer"]', detail);
    saveEl.outerHTML = saveButton("o", p.i, p.name, "b");
    list.nextElementSibling.innerHTML =
      directions(p) + link("Full details", "Offer/" + id, "b p g");
    for (let n of $$("[data-act^=set_nf]", section))
      handle(n, () => {
        filters.nf = n.dataset.act.slice(7);
        go("Nearby");
      });
  } else {
    sort.innerHTML =
      btn(
        filters.distance ? "Nearest first ▾" : "Best matches first ▾",
        "sort",
        "lk sm",
      ) + btn(s.nl ? "Show map" : "List only", "toggleMap", "lk sm");
    if (geoMsg)
      sort.insertAdjacentHTML(
        "beforebegin",
        '<p class="sm t2 gpsStatus" role="status">' + esc(geoMsg) + "</p>",
      );
    if (s.loc === "none" && !$(".note", section))
      sort.insertAdjacentHTML(
        "beforebegin",
        '<div class="note">Location is off. Distances are from ' +
          esc(area()) +
          ".</div>",
      );
    function show() {
      list.innerHTML =
        items.slice(0, maxResults).map(placeRow).join("") ||
        '<div class="box pad col"><h2>No places match</h2><p>Change the category or expand your search.</p>' +
          btn("Search all Chennai", "resetFilters") +
          "</div>";
      if (items.length > maxResults) {
        list.insertAdjacentHTML("beforeend", btn("Show more", "morePlaces"));
        handle($("[data-do=morePlaces]"), () => {
          maxResults += 20;
          show();
        });
      }
    }
    show();

    txt(
      ".results > p.sm.t3",
      "Places from OpenStreetMap. Sample discounts are illustrative. Check merchant eligibility with the issuer.",
    );
  }
  panel.className = "mapPanel";
  panel.innerHTML =
    '<div id="map"></div><div class="mapActions">' +
    btn("All Chennai", "city", "b") +
    btn("Search this area", "recenter", "b") +
    "</div>";
  panel.hidden = !!s.nl && !active;
  if (!panel.hidden) {
    map = drawMap($("#map"), {
      areas: s.lang === "ta" ? areas.map(([a, y, x]) => [t(a), y, x]) : areas,
      center: center(),
      range: radius(),
      points: items,
      shopName,
      active,
      select: (p) => {
        go("NearbyOffer/" + p.i);
      },
      move: (p) => {
        chooseArea(s.area, [p.lat, p.lng]);
        if (active) go("Nearby");
      },
      dark: theme() === "dark",
      gps,
    });
  }
  if (route === "NearbyFilters") {
    let groups = $$(".modal h3");
    groups[0].nextElementSibling.insertAdjacentHTML(
      "beforeend",
      '<button class="chip" data-act="set_rad_e" data-aria-pressed="rad_e">All Chennai</button>',
    );
    groups[1].nextElementSibling.innerHTML =
      wallet()
        .map(
          (c) =>
            '<button class="chip" aria-pressed="' +
            !filters.excluded?.includes(c.id) +
            '" data-do="exclude:' +
            c.id +
            '">' +
            esc(c.name) +
            "</button>",
        )
        .join("") || link("Add a card", "AddCard");
    groups[3].textContent = "Card matches only";
    groups[3].closest(".li").querySelector("[role=switch]")?.setAttribute("aria-label", "Card matches only");
    txt("p", "Includes possible category matches", groups[3].parentElement);
    filters.on ??= false;
    named("Clear all", () => {
      filters = {};
      s.rad = s.ds = "c";
      go("Nearby");
    });
    filterCount();
  }
}
function directions(p) {
  return (
    '<a class="b" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' +
    p.xy.join(",") +
    '">Directions ↗</a>'
  );
}
function home() {
  const t = new Date().toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
  let hour = Number(
      new Date().toLocaleTimeString("en-GB", {
        hour: "2-digit",
        timeZone: "Asia/Kolkata",
      }),
    ),
    msg = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const choices = nearbyPlaces(true),
    ctx = s.ctx;
  const range = radius();
  const local = choices.filter((x) => range === 60 || x.dist <= range);
  const preferred = ctx === "exam" ? "tiffin" : "dinner";
  const ranked = [...local].sort(
    (a, b) =>
      Number(b.match?.id === preferred && !b.priority) -
      Number(a.match?.id === preferred && !a.priority),
  );
  // Show each benefit once, even when many branches have the same offer.
  const seen = new Set();
  const offers = ranked.filter(({ match }) => {
    if (!match || seen.has(match.id)) return false;
    seen.add(match.id);
    return true;
  });
  // Keep the button useful even in areas with only one matched benefit.
  if (offers.length < 2) {
    const names = new Set(offers.map((x) => norm(x.name)));
    for (const place of ranked.concat(choices)) {
      const key = norm(place.name);
      if (names.has(key) || (place.match && seen.has(place.match.id))) continue;
      names.add(key);
      if (place.match) seen.add(place.match.id);
      offers.push(place);
      if (offers.length >= 10) break;
    }
  }
  if (!offers.length) {
    html(".hero", '<h1>Explore your card benefits</h1><p>Choose a location to see nearby offers.</p>'+link("Browse benefits","Perks")+btn("Choose area","areas"));
    return;
  }
  const index = (s.alt || 0) % offers.length;
  const top = offers[index],
    place = top.name;
  let hero = $('sc-if[value="ctx_' + ctx + '"] .hero');
  if (!hero) return;
  let travel = ["home", "air"].includes(ctx),
    p = travel
      ? myPerks().find(
          (b) =>
            b.cat === (ctx === "air" ? "lounge" : "travel") &&
            !state.inactive[b.card],
        )
      : top.match;
  if (!travel) {
    $("img", hero).src = asset(pictures[top.cat]);
    $("h2", hero).setAttribute("aria-live", "polite");
  }
  txt(".page h1", "Good " + msg + (state.nick ? ", " + displayName(state.nick) : ""));
  txt(
    ".page header p",
    t +
      " · " +
      area() +
      ". " +
      {
        near: "Explore the places around you.",
        exam: "Discover food nearby.",
        home: "Travel perks come first.",
        air: "Check your airport benefits.",
      }[ctx],
  );
  txt(
    ".row p",
    (p?.sample
      ? "Sample offer"
      : p
        ? "Check eligibility"
        : travel
          ? "Your wallet"
          : "Explore nearby") +
      " · " +
      (travel ? "Travel" : area()),
    hero,
  );
  txt(
    "h2",
    travel
      ? ctx === "air"
        ? "Wait in the lounge, not at the gate"
        : "Make the most of your next trip"
      : top.cat !== "dining"
        ? shopName(top.name)
        : (ctx === "exam"
            ? "Late-night tiffin at "
            : hour < 11
              ? "Breakfast at "
              : hour < 16
                ? "Lunch at "
                : "Dinner at ") + place,
    hero,
  );
  txt(
    ".col p",
    p?.id === "dinner"
      ? "Flat 15% off when the bill is above ₹500. An ₹800 meal comes to ₹680 in this SBI Student Plus example."
      : p
        ? p.title +
          " · " +
          p.short +
          " · " +
          card(p.card).name +
          (p.sample ? "" : " · Check eligibility.")
        : travel
          ? "Compare your cards for travel benefits."
          : "Find directions and check whether your card earns rewards here.",
    hero,
  );
  const [a, b] = $$("a", hero);
  a.href = travel ? (p ? "#PerkDetail/" + p.id : "#Perks") : "#Offer/" + top.i;
  a.textContent = p ? "How to use it" : "See details";
  b.href = travel ? "#Compare" : "#NearbyOffer/" + top.i;
  b.textContent = travel ? "Compare cards" : top.distance + " away, show me";
  named(
    "Not for me",
    () => {
      if (travel) s.ctx = "near";
      s.alt = travel ? 0 : (index + 1) % offers.length;
      sync();
      render(true);
    },
    hero,
  );
  html(
    ".cards3",
    wallet()
      .map((c) => '<a href="#CardDetail/' + c.id + '">' + pc(c) + "</a>")
      .join(""),
  );
}
// Keep the bill and disclosure open across Save, theme and language changes.

const clockIcon =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>';
const trashIcon =
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>';
function saveHistory(next) {
  const old = state.activity;
  state.activity = next;
  if (!sync()) {
    state.activity = old;
    return false;
  }
  render(true);
  return true;
}
function showActivity() {
  const entries = (state.activity || [])
    .filter((x) => x.used)
    .sort((a, b) => b.day.localeCompare(a.day));
  const count = entries.length
    ? '<span class="historyCount">' + entries.length + "</span>"
    : "";
  const active = route === "Activity";
  if (active)
    $$(".side [aria-current]").forEach((n) =>
      n.removeAttribute("aria-current"),
    );
  $('.side a[href="#Saved"]')?.insertAdjacentHTML(
    "afterend",
    `<a class="n" href="#Activity" ${active ? 'aria-current="page"' : ""}>${clockIcon}<span>Activity</span>${count}</a>`,
  );
  if (route === "Menu")
    $('.page a[href="#Saved"]')?.insertAdjacentHTML(
      "afterend",
      `<a class="li" href="#Activity"><span class="ic" style="background:#7A1230;width:44px;height:44px">${clockIcon}</span><h3 class="g">Activity</h3>${count}</a>`,
    );
  if (!active) return;
  txt(".mtop .g", "Activity");
  const page = $(".page");
  page.classList.add("historyPage");
  const ta = s.lang === "ta",
    tr = (x) => (ta ? t(x) : x);
  document.title = "Perkpath · " + tr("Activity");
  const counts = new Map();
  let total = 0,
    points = 0;
  for (const x of entries) {
    counts.set(x.card, (counts.get(x.card) || 0) + 1);
    total += Math.round((x.amount || 0) * 100);
    points += x.points || 0;
  }
  const top = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  const names = [
    ...new Set([...counts.keys(), ...wallet().map((c) => c.name)]),
  ];
  page.innerHTML = `<h1>Activity &amp; Savings History</h1>
 <section class="metrics">${[
   ["Total Saved", money(total / 100)],
   ["Offers Redeemed", entries.length],
   ["Top Card Used", top || "—"],
 ]
   .map(
     ([key, value], i) =>
       `<div class="box"><span class="sm t2">${key}</span><strong>${esc(value)}</strong>${!i && points ? `<small>${points.toLocaleString("en-IN")} ${tr("points")}</small>` : ""}</div>`,
   )
   .join("")}</section>
 <div class="historyTools"><input class="in" type="search" aria-label="Search activity" placeholder="Search merchants, offers or cards"><button class="b p" id="addLog">+ Log Offer</button></div>
 <div class="historyFilters">${["All Cards", ...names].map((n, i) => `<button class="chip" aria-pressed="${!i}">${esc(n)}</button>`).join("")}</div>
 <section id="redemptions" aria-live="polite"></section>`;
  $("#addLog").onclick = () => manualLog(names);
  const search = $(".historyTools input"),
    results = $("#redemptions"),
    buttons = $$(".historyFilters button");
  let selected;
  buttons.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        selected = names[i - 1];
        buttons.forEach((n) => n.setAttribute("aria-pressed", n === btn));
        draw();
      }),
  );
  search.oninput = draw;
  function when(x) {
    const day =
      x.day === date()
        ? tr("Today")
        : new Date(x.day).toLocaleDateString(ta ? "ta-IN" : "en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Kolkata",
          });
    return x.usedAt
      ? day +
          ", " +
          new Date(x.usedAt).toLocaleTimeString(ta ? "en-GB" : "en-US", {
            hour: "numeric",
            minute: "2-digit",
            hour12: !ta,
            timeZone: "Asia/Kolkata",
          })
      : day;
  }
  function amounts(x) {
    const value =
      x.points != null
        ? (x.amount ? money(x.amount) + " " + tr("saved") + " · " : "") +
          x.points.toLocaleString("en-IN") +
          " " +
          tr("points")
        : x.estimate != null
          ? money(x.estimate) +
            " · " +
            tr(
              {
                credit: "Estimated credit",
                waiver: "Estimated waiver",
                cashback: "Estimated cashback",
              }[x.kind] || "Estimated",
            )
          : money(x.amount || 0) + " " + tr("saved");
    return `<div class="historyAmount">${x.bill != null ? money(x.bill) + " " + tr("bill") + " → " : ""}<b>${value}</b></div>`;
  }
  function draw() {
    const q = search.value.trim().toLowerCase();
    const rows = entries.filter(
      (x) =>
        (!selected || x.card === selected) &&
        [x.product, shopName(x.product), x.offer, tr(x.offer), x.card].some(
          (str) => str.toLowerCase().includes(q),
        ),
    );
    if (!rows.length) {
      results.innerHTML = `<div class="box historyEmpty">${clockIcon}<h2>${entries.length ? "No matching offers" : "No offers logged yet"}</h2>${entries.length ? '<button class="b">Clear filters</button>' : link("Explore Nearby offers", "Nearby", "b p")}</div>`;
      if (entries.length)
        $("button", results).onclick = () => {
          search.value = "";
          buttons[0].click();
        };
      return;
    }
    results.innerHTML = rows
      .map(
        (x) =>
          `<article class="historyRow"><div><h3>${esc(shopName(x.product))}</h3><p class="t2">${x.sample ? "<span>Sample</span> · " : ""}${esc(tr(x.offer))}</p></div><span class="historyBadge">${esc(x.card)}</span><div>${amounts(x)}<time class="t2">${when(x)}</time></div><div class="row"><button class="lk">View Offer</button><button class="b q i" aria-label="Remove offer">${trashIcon}</button></div></article>`,
      )
      .join("");
    $$("article", results).forEach((row, i) => {
      const x = rows[i];
      $(".lk", row).onclick = () => offerGuideDrawer(x, when(x), amounts(x));
      $("[aria-label]", row).onclick = () =>
        confirmAction("Remove this entry from Activity?", () =>
          saveHistory(state.activity.filter((item) => item !== x)),
        );
    });
  }
  draw();
}
function offerGuideDrawer(x, when, amounts) {
  const c =
    (x.cardId && card(x.cardId)) || cards().find((c) => c.name === x.card);
  const b =
    (x.benefitId && perk(x.benefitId)) ||
    core.find((b) => b.title === x.offer && b.card === c?.id);
  const p = base[x.placeId];
  const d = dialog(
    "View Offer",
    `<h2>${esc(shopName(x.product))}</h2><p>${esc(x.offer)}</p><span class="t2">${when}</span>${amounts}<strong>${esc(x.card)}</strong>
 ${x.sample || b?.sample ? "<p>Sample offer</p>" : ""}
 ${b ? `<h3>Check eligibility</h3><p>${esc(b.short)}</p><h3>Card details &amp; exclusions</h3><p class="t2">${esc(b.terms)}</p>` : ""}
 ${c?.art != null ? pc(c) : ""}${source(c)}${p?.xy && p.name === x.product ? directions(p) : ""}`,
  );
  d.classList.add("guideDrawer");
}
function manualLog(names) {
  const d = dialog(
    "+ Log Offer",
    `<form class="manualLog">${[
      ["product", "Merchant or product"],
      ["offer", "Offer title"],
      ["card", "Card used", 'list="logCards"'],
      [
        "bill",
        "Bill amount (₹)",
        'type="number" min="0.01" step="0.01" max="999999999"',
      ],
      [
        "amount",
        "Cash saved (₹)",
        'type="number" min="0" step="0.01" value="0"',
      ],
      [
        "points",
        "Reward points",
        'type="number" min="0" max="999999999" value="0"',
      ],
      ["day", "Date used", `type="date" value="${date()}" max="${date()}"`],
    ]
      .map(
        ([key, title, props = ""]) =>
          `<label>${title}<input class="in" required maxlength="100" name="${key}" ${props}></label>`,
      )
      .join("")}
 <datalist id="logCards">${names.map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>
 <button class="b p" type="submit">Log Offer</button></form>`,
  );
  const form = $("form", d);
  form.oninput = () => (form.elements.amount.max = form.elements.bill.value);
  form.onsubmit = (e) => {
    e.preventDefault();
    const x = Object.fromEntries(new FormData(form));
    for (const key of ["product", "offer", "card"]) {
      x[key] = x[key].trim();
      if (!x[key]) {
        form.elements[key].value = "";
        form.reportValidity();
        return;
      }
    }
    if (+x.amount > +x.bill) return;
    saveHistory([
      {
        ...x,
        amount: +x.amount,
        bill: +x.bill,
        points: +x.points || null,
        used: true,
        usedAt: x.day === date() ? Date.now() : null,
        token: crypto.randomUUID?.() || String(Date.now()),
      },
      ...(state.activity || []),
    ]);
  };
}
function billPanel(b, draft) {
  const { kind } = ruleFor(b.id);
  const extra =
    kind === "pair"
      ? "Lower ticket price (optional)"
      : kind === "multiplier"
        ? "Base points (optional)"
        : null;
  return `<section class="box billPanel"><h2>What you’ll pay</h2>
 <label for="bill" class="sm t2">${kind === "pair" ? "Total for two tickets before fees" : kind === "discount" ? "Bill before discount" : "Eligible bill amount"}</label>
 <div class="amountBox"><span>₹</span><input id="bill" inputmode="decimal" autocomplete="off" maxlength="14" value="${esc(draft.bill)}"></div>
 <div class="billChoices">${[300, 500, 800, 1200].map((v) => `<button type="button" data-bill="${v}">${money(v)}</button>`).join("")}</div>
 ${extra ? `<label for="extraValue" class="sm t2">${extra}</label><input id="extraValue" class="in" inputmode="decimal" maxlength="12" value="${esc(draft.extra || "")}">` : ""}
 <div class="billSummary" aria-live="polite"><div><span id="benefitLabel"></span><strong id="savedAmount"></strong></div>
 <div><b>You pay</b><strong id="payAmount"></strong></div></div>
 <p class="sm t2" id="billNote"></p></section>`;
}
function bindBill(b, draft, logged = null) {
  const { kind, rate, factor } = ruleFor(b.id);
  const ta = s.lang === "ta",
    say = (en, local) => (ta ? local : en);
  const bill = $("#bill"),
    extra = $("#extraValue"),
    mark = $("#markUsed"),
    presets = $$("[data-bill]");
  const label = {
    discount: rate
      ? say(rate + "% off", rate + "% தள்ளுபடி")
      : "Instant discount",
    points: rate
      ? say(rate + "% reward points", rate + "% வெகுமதிப் புள்ளிகள்")
      : "Reward points",
    multiplier: say(
      (b.id === "wpoints" ? "Up to " : "") + factor + "× base points",
      factor + " மடங்கு புள்ளிகள்" + (b.id === "wpoints" ? " வரை" : ""),
    ),
    cashback: say(rate + "% cashback", rate + "% பணத் திருப்பம்"),
    credit: "Amazon Pay credit",
    pair: "Free ticket",
    waiver: rate
      ? say(rate + "% fee waiver", rate + "% கட்டண விலக்கு")
      : "Fee waiver",
    other: "Card benefit",
  }[kind];
  txt("#benefitLabel", label);
  const parse = (v) => {
    const n = v.trim().replace(/^₹\s*/, "");
    if (
      !/^(?:\d{1,9}|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{0,2})?$/.test(
        n,
      )
    )
      return NaN;
    return Math.round(Number(n.replaceAll(",", "")) * 100);
  };
  function calculate() {
    draft.bill = bill.value;
    draft.extra = extra?.value || "";
    const cents = parse(draft.bill);
    const input = !draft.extra.trim()
      ? null
      : kind === "pair"
        ? parse(draft.extra)
        : /^\d{1,9}$/.test(draft.extra)
          ? Number(draft.extra)
          : NaN;
    const result = estimate(b.id, cents, input);
    const {
      valid,
      qualified,
      invalidExtra,
      value,
      discount,
      due,
      instant,
      isPoints,
    } = result;
    const ok = qualified && !invalidExtra && (value === null || value > 0);
    presets.forEach((n) => {
      n.setAttribute("aria-pressed", Number(n.dataset.bill) * 100 === cents);
      n.disabled = !!logged;
    });
    bill.readOnly = !!logged;
    if (extra) extra.readOnly = !!logged;
    const display =
      value === null
        ? null
        : isPoints
          ? value.toLocaleString("en-IN") + say(" points", " புள்ளிகள்")
          : money(value / 100);
    txt(
      "#savedAmount",
      !valid || invalidExtra
        ? "—"
        : (display ?? (factor ? "Enter base points" : "Rate varies")),
    );
    txt("#payAmount", due === null ? "—" : money(due / 100));
    const notes = {
      points: rate
        ? "Earn 5 points per ₹100 in this example. Pay the full bill now. Points are credited later and their cash value varies."
        : "Pay the full bill. Your issuer sets the points rate and redemption value.",
      multiplier:
        "Pay the full bill. The multiplier applies to base points, not the bill amount.",
      cashback:
        "Pay the full bill now. Estimated cashback is credited later, subject to eligibility and remaining limits.",
      credit:
        "Pay the full bill. Eligible Prime members can earn up to this amount as Amazon Pay balance.",
      waiver:
        "The waiver applies to the fuel surcharge, not the fuel price. Check your statement for the actual waiver.",
      pair:
        input === null
          ? "Assumes two equal-priced tickets. Enter the cheaper ticket price if they differ. Fees and taxes are extra."
          : "The cheaper ticket is free. Fees and taxes are extra.",
      discount: b.sample
        ? "Sample estimate before taxes. Check the discount on your receipt."
        : "Estimate for an eligible purchase. Check limits and apply the offer at checkout.",
      other:
        "No fixed rate is available. Check the issuer’s terms before paying.",
    };
    txt(
      "#billNote",
      !valid
        ? "Enter a valid bill amount."
        : invalidExtra
          ? kind === "pair"
            ? "Enter a positive price no higher than half the total."
            : "Enter whole base points."
          : !qualified
            ? b.id === "dinner"
              ? "The bill must be above ₹500."
              : b.short
            : notes[kind],
    );
    if (mark) {
      mark.disabled = !!logged || !ok;
      mark.textContent = logged ? "Offer used ✓" : "Mark Offer as Used";
      const hint = logged
        ? "Saved to Activity"
        : !ok
          ? "Check the amount and eligibility."
          : instant
            ? say(
                "Add " + display + " to Activity after you pay.",
                "செலுத்திய பிறகு " + display + " சேமிப்பைச் செயல்பாடுகளில் சேருங்கள்.",
              )
            : isPoints && display
              ? say(
                  "Record " + display + " separately from cash savings.",
                  display + " பணச் சேமிப்பிலிருந்து தனியாகப் பதிவாகும்.",
                )
              : "Record this use separately from cash savings.";
      txt("#logHint", hint);
    }
    return {
      bill: cents / 100,
      amount: discount / 100,
      kind,
      extra: draft.extra,
      points: isPoints ? value : null,
      estimate: !instant && !isPoints && value !== null ? value / 100 : null,
    };
  }
  bill.oninput = calculate;
  if (extra) extra.oninput = calculate;
  presets.forEach(
    (n) =>
      (n.onclick = () => {
        bill.value = n.dataset.bill;
        calculate();
      }),
  );
  calculate();
  return calculate;
}

function offer() {
  const p =
    nearbyPlaces(true).find((x) => x.i === Number(id)) || nearbyPlaces()[0];
  if (!p) return;
  const b = p.match,
    c = card(b?.card),
    rule = ruleFor(b?.id),
    rate = rule.kind === "discount" ? rule.rate : null;
  const ta = s.lang === "ta";
  const say = (en, local) => (ta ? local : en);
  const page = $(".page");
  const back =
    history.state?.offerBack ||
    (previous.startsWith("Offer/") ? "Nearby" : previous);
  if (route === "Offer" && !history.state?.offerBack)
    history.replaceState({ ...history.state, offerBack: back }, "");
  const already = () =>
    state.activity?.find(
      (x) => x.used && x.token && x.token === history.state?.usedToken,
    );
  if (!offerDraft || offerDraft.id !== p.i || offerDraft.bid !== b?.id)
    offerDraft = {
      id: p.i,
      bid: b?.id,
      bill: String(already()?.bill ?? 800),
      extra: already()?.extra ?? "",
      open: false,
    };
  const draft = offerDraft;
  const merchant = shopName(p.name);
  const title = rate
    ? ta
      ? t(rate + "% off at " + p.name)
      : rate + "% off at " + p.name
    : merchant;
  const distance = ta ? t(p.distance) + " தொலைவில்" : p.distance + " away";
  const eligible =
    {
      tiffin: say(
        "Dine-in only, after 9:00 PM at this branch.",
        "இந்தக் கிளையில் இரவு 9 மணிக்குப் பிறகு அமர்ந்து சாப்பிடுவதற்கு மட்டும்.",
      ),
      dinner: say(
        "Dine in at this branch and spend more than ₹500 before taxes.",
        "இந்தக் கிளையில் அமர்ந்து சாப்பிடுங்கள். வரிக்கு முன் பில் ₹500-க்கு மேல் இருக்க வேண்டும்.",
      ),
      health: say(
        "Ask the pharmacist which medicines qualify at this branch before billing.",
        "பில் போடும் முன் எந்த மருந்துகளுக்குச் சலுகை கிடைக்கும் என்று கேளுங்கள்.",
      ),
      books: say(
        "Check that this bookstore and your purchase qualify for the 5% points offer.",
        "இந்தக் கடையும் உங்கள் புத்தகங்களும் 5% புள்ளிச் சலுகைக்குத் தகுதியானவையா எனப் பார்க்கவும்.",
      ),
      fuel: say(
        "Ask the attendant if this station and your fuel amount qualify for the waiver.",
        "இந்த நிலையத்திலும் உங்கள் தொகைக்கும் கட்டண விலக்கு கிடைக்குமா என்று கேளுங்கள்.",
      ),
      movies: say(
        "Choose two tickets at a participating cinema. Check the lower-priced ticket is free.",
        "பங்கேற்கும் திரையரங்கில் இரண்டு டிக்கெட்டுகளைத் தேர்ந்தெடுத்து குறைந்த விலை டிக்கெட் இலவசமா எனப் பார்க்கவும்.",
      ),
    }[b?.id] || b?.short;
  const pay =
    rule.kind === "points" || rule.kind === "multiplier"
      ? say(
          "Pay the full bill with this card. Check your rewards statement for the points earned.",
          "இந்த அட்டையால் முழுத் தொகையையும் செலுத்துங்கள். புள்ளிகளை வெகுமதி அறிக்கையில் சரிபாருங்கள்.",
        )
      : b?.id === "tiffin"
        ? say(
            "Tap or swipe your card at billing. In this example, the 10% discount applies automatically.",
            "பில் செலுத்தும்போது அட்டையைத் தொடவும் அல்லது தேய்க்கவும். இந்த உதாரணத்தில் 10% தள்ளுபடி தானாகக் கிடைக்கும்.",
          )
        : rate && b.id !== "fuel"
          ? say(
              "Show the offer before paying. Check the discount on the bill, then tap or swipe your card.",
              "பணம் செலுத்தும் முன் சலுகையைக் காட்டி, தள்ளுபடியைச் சரிபார்த்து அட்டையைப் பயன்படுத்துங்கள்.",
            )
          : say(
              "Check the payment method with the issuer. Use this card and keep the receipt to verify the benefit.",
              "வழங்குநரிடம் கட்டண முறையை உறுதிசெய்து இந்த அட்டையைப் பயன்படுத்துங்கள். ரசீதை வைத்திருங்கள்.",
            );
  $(".mtop")?.remove();
  page.classList.add("offerFlow");
  page.innerHTML = `
 <a class="offerBack row" href="#${esc(back)}"><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M13 4l-6 6 6 6"/></svg>Back</a>
 <header class="offerHead"><div class="row">${icon(p.cat)}<div class="g"><p class="sm t2">${b?.sample ? "Sample offer" : b ? "Possible match" : "Place"} · ${esc(p.local)} · ${distance}</p><h1>${esc(title)}</h1></div></div>
 <div class="row offerActions">${directions(p)}${saveButton("o", p.i, p.name)}${btn("Share", "share")}</div></header>
 ${
   b && c
     ? `<div class="offerColumns">
 ${billPanel(b, draft)}
 <section class="offerSteps"><h2>How to use it</h2>
 <ol><li><h3>Check eligibility</h3><p class="t2">${esc(eligible)}</p></li>
 <li><h3>${esc(ta ? c.name + " அட்டையால் செலுத்துங்கள்" : "Pay with " + c.name)}</h3><p class="t2">${pay}</p></li>
 <li><h3>${rate || rule.kind === "pair" ? "Log your savings" : "Record this benefit"}</h3><p class="t2" id="logHint" role="status"></p><button type="button" class="b p lg" id="markUsed">Mark Offer as Used</button></li></ol>
 </section></div>
 <details class="box offerTerms" ${draft.open ? "open" : ""}><summary><span class="miniCard">${pc(c)}</span><span class="g"><strong>Card details &amp; exclusions</strong><span class="sm t2">${esc(c.name)}</span></span><svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.7" fill="none" aria-hidden="true"><path d="M4 7l6 6 6-6"/></svg></summary>
 <div class="termsBody"><div>${pc(c)}</div><div class="col gap"><h3>In plain words</h3><p>${esc(b.short)}</p><h3>Exclusions</h3><p class="t2">${esc(b.id === "tiffin" ? say("This sample excludes takeaway, delivery and orders at or before 9:00 PM. Confirm participation at this branch before ordering.", "இந்த மாதிரிச் சலுகை பார்சல், வீட்டு விநியோகம் மற்றும் இரவு 9 மணி வரையிலான ஆர்டர்களுக்குப் பொருந்தாது. ஆர்டர் செய்யும் முன் கிளையில் உறுதிசெய்யுங்கள்.") : b.terms)}</p>${source(c)}</div></div></details>`
     : `<section class="box pad col gap"><h2>No verified offer here</h2><p>Check offers with the merchant before paying.</p>${link("Compare cards", "Compare")}</section>`
 }
 <footer class="row wrap sm t2"><span class="g">${esc(p.hours || "Confirm hours with the venue")}</span>${link("Report a problem", "ReportIssue/" + p.i, "lk")}</footer>`;
  for (const anchor of $$('a[target="_blank"]', page)) {
    if (!anchor.textContent.endsWith(" ↗")) continue;
    anchor.textContent = anchor.textContent.slice(0, -2);
    anchor.insertAdjacentHTML(
      "beforeend",
      '<svg class="externalMark" aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M4 3h9v9"/></svg>',
    );
  }
  if (!b || !c) return;
  const disclosure = $(".offerTerms");
  disclosure.ontoggle = () => {
    draft.open = disclosure.open;
  };
  const mark = $("#markUsed"),
    calculate = bindBill(b, draft, already());
  mark.onclick = () => {
    const values = calculate();
    if (mark.disabled) return;
    const token = crypto.randomUUID?.() || String(Date.now());
    const old = state.activity;
    state.activity = [
      {
        token,
        ...values,
        placeId: p.i,
        benefitId: b.id,
        cardId: c.id,
        usedAt: Date.now(),
        product: p.name,
        card: c.name,
        offer: b.title,
        used: true,
        day: date(),
        sample: !!b.sample,
      },
      ...(old || []),
    ];
    if (!sync()) {
      state.activity = old;
      return;
    }
    history.replaceState({ ...history.state, usedToken: token }, "");
    render(true);
  };
}
const cardRow = (c, setup = false) =>
  '<a class="li" href="#' +
  (setup
    ? "SetupCards"
    : state.cards.includes(c.id)
      ? "CardDetail/" + c.id
      : "AddCardFound/" + c.id) +
  '" data-cid="' +
  c.id +
  '"><span style="width:62px">' +
  pc({ ...c, name: "", type: "" }) +
  '</span><span class="g"><h3>' +
  esc(c.name) +
  '</h3><p class="sm t2">' +
  esc(c.type) +
  "</p></span>" +
  (state.cards.includes(c.id) ? '<span class="tag ok">In wallet</span>' : "") +
  "</a>";
let cardQuery = "";
function searchCards(q) {
  return cards().filter((c) =>
    matches(c.name + " " + c.type + " " + (c.id === "wow" ? "student" : ""), q),
  );
}
function walletPage() {
  const w = wallet(),
    c = card(id),
    m = $(".modal");
  if ($(".page .tile")) {
    txt(
      ".page header p",
      w.length +
        " cards, " +
        myPerks().length +
        " perks. " +
        (state.demo
          ? "Sample wallet. Pick your own cards to personalise."
          : "Only product names, never card numbers."),
    );
    $(".page .tile").parentElement.innerHTML = w
      .map(
        (c) =>
          '<a class="tile col" style="gap:16px" href="#CardDetail/' +
          c.id +
          '">' +
          pc(c) +
          '<span class="row"><span class="g"><h3>' +
          myPerks(c.id).length +
          ' perks</h3><p class="sm t2">' +
          esc(
            displayName(state.names[c.id]) ||
              myPerks(c.id)
                .map((b) => categories[b.cat])
                .filter((x, i, a) => a.indexOf(x) === i)
                .join(", ") ||
              "No benefits listed yet",
          ) +
          "</p></span></span></a>",
      )
      .join("");

    $(".page header").insertAdjacentHTML(
      "afterend",
      '<div class="row wrap">' +
        link("Compare cards", "Compare") +
        (state.demo ? btn("Use my own wallet", "personal", "lk") : "") +
        "</div>",
    );
  }
  if (!m) return;
  if (route === "CardRemove") {
    txt("h2", "Remove " + c.name + "?", m);
    m.setAttribute("aria-label", "Remove " + c.name + "?");
    m.removeAttribute("aria-labelledby");
    txt(
      "p",
      "Its benefits will disappear from recommendations. You can add it again at any time.",
      m,
    );
    for (const a of $$('a[href="#CardDetail"]', m))
      a.href = "#CardDetail/" + id;
    named(
      "Remove card",
      () => {
        state.cards = state.cards.filter((i) => i !== id);
        state.extra = state.extra.filter((b) => b.card !== id);
        state.saved = state.saved.filter(
          (x) => x.kind !== "p" || (perk(x.key) && perk(x.key).card !== id),
        );
        delete state.names[id];
        sync();
        go("Wallet");
      },
      m,
    );
  }
  if (route === "AddCard") {
    let input = $("#bank");
    input.value = cardQuery;
    input.placeholder = "Search " + cards().length + " cards or banks";
    input.maxLength = 70;
    function lookup() {
      cardQuery = redact(input.value);
      let hits = searchCards(cardQuery);
      html(
        ".list",
        hits
          .slice(0, 50)
          .map((c) => cardRow(c))
          .join("") || "<p>No exact match. Add your card by name.</p>",
        m,
      );
      $(".list", m).classList.add("pick");
    }
    input.oninput = lookup;
    named(
      "Clear",
      () => {
        input.value = "";
        lookup();
        input.focus();
      },
      m,
    );
    lookup();
    input.focus();
    txt(".row.wrap .sm.t2", "Any issuer, network or card type.", m);
    txt('a[href="#AddCardMissing"]', "Add unlisted card", m);
  }
  if (route === "AddCardMissing") {
    m.innerHTML =
      '<h2>Add a card by name</h2><p class="t2">Use the bank and product name. Never enter a card number.</p><label>Bank and card name<input class="in" id="customName" maxlength="64" value="' +
      esc(cardQuery) +
      '"></label><label>Network<select class="in" id="network">' +
      [
        "Visa",
        "Mastercard",
        "RuPay",
        "American Express",
        "Diners Club",
        "Discover",
        "JCB",
        "UnionPay",
        "Other",
      ]
        .map((v) => "<option>" + v + "</option>")
        .join("") +
      '</select></label><label>Card type<select class="in" id="kind"><option>Credit</option><option>Debit</option><option>Prepaid</option><option>Forex</option><option>Corporate</option></select></label><div class="row">' +
      link("Cancel", "AddCard") +
      btn("Continue", "new", "b p") +
      "</div>";
    named(
      "Continue",
      () => {
        let name = $("#customName").value.trim();
        if (
          name.length < 3 ||
          name !== redact(name) ||
          !/[a-z\u0b80-\u0bff]/i.test(name)
        )
          return toast("Enter a product name without payment details.");
        let c = cards().find((c) => norm(c.name) === norm(name));
        if (!c) {
          c = {
            id: "custom" + Date.now(),
            name,
            type: $("#network").value + " · " + $("#kind").value,
            art: state.cards.length % 4,
          };
          state.custom.push(c);
        }
        go(
          (state.cards.includes(c.id) ? "CardDetail/" : "AddCardFound/") + c.id,
        );
      },
      m,
    );
  }
  if (route === "AddCardDigits") {
    txt(
      "p",
      "We use six digits temporarily to suggest a network. Select your exact product by name.",
      m,
    );
    const box = $(".box", m);
    box.innerHTML = "Enter only the first six digits.";
    digits(m, (v) => {
      let network = /^4/.test(v)
        ? "Visa"
        : /^(5[1-5]|2[2-7])/.test(v)
          ? "Mastercard"
          : /^3[47]/.test(v)
            ? "American Express"
            : /^6/.test(v)
              ? "RuPay or Discover"
              : "Unconfirmed network";
      box.textContent =
        v.length === 6
          ? network + " · Confirm your bank and variant by name."
          : "Enter only the first six digits.";
    });
    let a = $(".b.p", m);
    a.textContent = "Choose product";
    a.href = "#AddCard";
    cardQuery = "";
  }
  if (route === "AddCardFound") {
    $(".pc", m).outerHTML = pc(c);
    html(
      ".list",
      myPerks(id)
        .slice(0, 3)
        .map((b) =>
          row(
            b.title,
            b.short,
            "PerkDetail/" + b.id,
            b.cat,
            b.sample ? "Sample" : "",
          ),
        )
        .join("") ||
        "<p>Check with the issuer for this card’s benefits.</p>" + source(c),
      m,
    );
    handle($(".b.p", m), () => {
      if (!state.cards.includes(id)) state.cards.push(id);
      state.names[id] = redact($("#nick").value).slice(0, 38);
      cardQuery = "";
      sync();
      go("CardDetail/" + id);
      toast("Card added");
    });
  }
}
function detail() {
  const c = card(id),
    bs = myPerks(id);
  $(".page .pc").outerHTML = pc(c);
  txt(".page h1", c.name);
  for (const n of $$("header b,header h2,.top b,span.g")) if (n.textContent.trim() === "SBI Student Plus") n.textContent = c.name;
  txt(
    ".page h1+p",
    c.type +
      " · " +
      (bs.length
        ? "Confirm eligibility with your issuer."
        : "Check with your issuer for available benefits."),
  );
  anchor('a[href="#CardRemove"]', "CardRemove/" + id);
  anchor('a[href="#AskFood"]', "Ask/" + id);
  $$("dd").forEach(
    (n, i) =>
      (n.textContent = [
        bs.length,
        c.type,
        displayName(state.names[id]) || "None",
        c.url ? "Issuer page" : "Check issuer",
      ][i]),
  );
  $$("dl dt").at(-1).textContent = "Source";
  $(".grid2 section .list + button")?.remove();
  txt(".grid2 .note a", "Get help");
  html(
    ".grid2 section .list",
    bs
      .map((b) =>
        row(
          b.title,
          b.short,
          "PerkDetail/" + b.id,
          b.cat,
          b.sample ? "Sample" : "",
        ),
      )
      .join("") +
      (c.url ? '<div class="row wrap gap">' + source(c) + "</div>" : ""),
  );
  $(".grid2 section:nth-child(2) > .col")?.remove();
  filters.cs1 = !state.inactive[id];
  filters.cs2 = !state.muted?.[id];
}
function perksPage() {
  let all = myPerks(),
    f = filters.pf || "all",
    bs = all.filter(
      (b) =>
        f === "all" ||
        ({ lounge: "t", travel: "t", forex: "t", movies: "f" }[b.cat] ||
          "m") === f,
    );
  txt(
    ".page header p",
    all.length +
      " perks on " +
      state.cards.length +
      " cards. " +
      (state.demo
        ? "Sample offers are labelled."
        : "Check issuer terms before spending."),
  );
  let gallery = $(".gal"),
    model = $(".tile", gallery);
  gallery.replaceChildren();
  for (let b of bs) {
    let n = model.cloneNode(true);
    n.href = "#PerkDetail/" + b.id;
    $("img", n).src = asset(pictures[b.cat]);
    txt("h3", b.title, n);
    txt(".tag", b.sample ? "Sample" : b.custom ? "Your terms" : "Issuer", n);
    txt(".t2", b.short, n);
    txt(".t3", card(b.card).name, n);
    gallery.append(n);
  }
  if (!bs.length)
    gallery.innerHTML =
      "<p>No matching benefits yet. Try another category or add a card.</p>";
  gallery.nextElementSibling.innerHTML = link("Add a card", "AddCard", "b p");
  $(".page > section.box")?.remove();
}
function perkPage() {
  let b = perk(id);
  if (!b || (b.sample && !state.demo)) {
    html(
      ".page",
      "<h1>Benefit unavailable</h1><p>Check the benefits in your wallet or contact your issuer.</p>" +
        link("Back to perks", "Perks"),
    );
    return;
  }
  const c = card(b.card);
  if (route === "PerkTerms") {
    const ta = s.lang === "ta";
    const title = ta ? t(b.title) : b.title;
    const paragraphs = b.custom
      ? [b.original || b.terms]
      : [b.terms, ...benefitTerms(b.id, ta)];
    const heading = b.custom
      ? "Your imported terms"
      : b.sample
        ? "Sample terms"
        : "Issuer summary";
    html(
      ".page",
      link("‹ " + (ta ? "திரும்பு" : "Back"), "PerkDetail/" + b.id, "lk") +
        `<article class="benefitTerms col"><header class="col"><p class="sm t2"><span>${heading}</span> · ${esc(c.name)}</p><h1>${esc(title)}</h1>${b.short && b.short !== b.terms ? `<p class="t2">${esc(b.short)}</p>` : ""}</header>
      <section class="box col"><h2>Terms and conditions</h2>
      ${paragraphs.map((p, i) => `${i === 2 ? "<h3>Documentation and claims</h3>" : ""}<p class="terms">${esc(p)}</p>`).join("")}</section>
      ${source(c)}</article>`,
    );
    return;
  }
  if (b.id === "lounge") {
    let remaining = Math.max(0, 2 - (state.used || 0));
    txt(".page h1", "Airport lounge visits · Sample");
    txt(
      ".hero p",
      "Food, Wi-Fi and a quiet seat before you fly. " +
        remaining +
        (remaining === 1 ? " free visit left in this example." : " free visits left in this example."),
    );
    html(
      ".hero .row",
      btn("How many are left?", "askBalance", "b w lg") +
        saveButton("p", b.id, b.title, "b gl lg"),
    );
    named("How many are left?", () =>
      ask("How many lounge visits do I have left?", b),
    );
    html(
      ".page .grid2",
      '<section class="col gap"><h2>This quarter</h2><h1>' +
        remaining +
        (remaining === 1 ? " visit left</h1><p>" : " visits left</h1><p>") +
        esc(b.terms) +
        '</p><div class="row">' +
        btn("Mark one used", "useVisit", "b p") +
        btn("Reset", "resetVisits") +
        '</div></section><section class="col gap"><h2>Comes with</h2>' +
        pc(c) +
        link("Read terms", "PerkTerms/" + b.id) +
        "</section>",
    );
    named("Mark one used", () => {
      state.used = Math.min(2, (state.used || 0) + 1);
      sync();
      render(true);
    });
    named("Reset", () => {
      state.used = 0;
      sync();
      render(true);
    });
    return;
  }
  txt(".hero h1", b.title);
  txt(".hero p", (b.sample ? "Sample terms · " : "") + b.short);
  $(".hero img").src = asset(pictures[b.cat]);
  html(
    ".hero .row",
    saveButton("p", b.id, b.title, "b w lg") +
      link("Compare", "Compare", "b gl lg"),
  );
  const grid = $(".page .grid2");
  grid.classList.add("benefitGrid");
  const hasBill = Object.hasOwn(rules, b.id);
  const preview = { bill: "800" };
  const check =
    b.id === "travel"
      ? "<h3>Before arranging transport</h3><p>Seek urgent care first. As soon as it is safe, call the assistance number on your policy. Ask who can approve the transfer and which medical records you need.</p>"
      : "<h3>Before you pay</h3><p>Confirm the exact variant, spending period, limits and excluded transactions with " +
        esc(c.name) +
        ".</p>";
  const advice = '<div class="box pad col gap">' + check + source(c) + "</div>";
  grid.innerHTML = `
    <section><h2>In plain words</h2>
      <div class="col"><p>${esc(b.terms)}</p>${hasBill ? billPanel(b, preview) : advice}</div>
      ${link("Read terms", "PerkTerms/" + b.id)}</section>
    <section><h2>Comes with</h2>
      <div class="col"><a href="#CardDetail/${esc(c.id)}">${pc(c)}</a>${hasBill ? advice : ""}</div>
      ${btn("Ask about this", "askperk")}</section>`;
  if (hasBill) bindBill(b, preview);
  if (b.custom) {
    grid.insertAdjacentHTML(
      "afterend",
      btn("Delete imported benefit", "removeTerms", "b q d"),
    );
    handle($("[data-do=removeTerms]"), () =>
      confirmAction(
        "Remove this imported benefit and its terms from this browser?",
        () => {
          state.extra = state.extra.filter((x) => x.id !== b.id);
          state.saved = state.saved.filter((x) => x.key !== b.id);
          sync();
          go("Perks");
        },
      ),
    );
  }
  named("Ask about this", () => ask(s.lang === "ta" ? t(b.title) : b, b));
}
function compare() {
  let w = wallet(),
    cats = [
      "dining",
      "books",
      "forex",

      "lounge",
      "movies",
      "fuel",
      "groceries",
      "shopping",
      "travel",
    ],
    target = {
      food: "dining",
      book: "books",
      exam: "forex",

      trip: "lounge",
    }[filters.cf || "book"];
  txt("[data-act=set_cf_exam]", "Overseas payment");
  txt("[data-act=set_cf_book]", "Books");
  txt("[data-act=set_cf_trip]", "Airport lounge");
  let matches = w.flatMap((c) => myPerks(c.id)).filter((p) => p.cat === target);
  let best = matches.find((b) => !b.sample) || matches[0],
    c = card(best?.card);
  html(
    ".page section.box",
    c
      ? '<span style="width:90px">' +
          pc({ ...c, name: "", type: "" }) +
          '</span><span class="g"><h2>' +
          esc(c.name) +
          "</h2><p>" +
          (best.sample ? "Sample · " : "") +
          esc(best.short) +
          "</p></span>" +
          link("Open card", "CardDetail/" + c.id, "b k")
      : "No confirmed match in your wallet. " + link("Add a card", "AddCard"),
  );
  html(
    "table",
    "<thead><tr><th>Benefits</th>" +
      w
        .map(
          (c) =>
            '<th style="min-width:180px">' +
            link(c.name, "CardDetail/" + c.id, "lk") +
            "</th>",
        )
        .join("") +
      "</tr></thead><tbody>" +
      cats
        .map(
          (cat) =>
            "<tr><th>" +
            categories[cat] +
            "</th>" +
            w
              .map(
                (c) =>
                  "<td>" +
                  (myPerks(c.id)
                    .filter((b) => b.cat === cat)
                    .map((b) =>
                      link(
                        (b.sample ? "Sample · " : "") + b.title,
                        "PerkDetail/" + b.id,
                        "",
                      ),
                    )
                    .join("<br>") || "—") +
                  "</td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody>",
  );
}
function saved(kind, key) {
  return state.saved.some((x) => x.kind === kind && x.key == key);
}
function saveButton(kind, key, title, cls = "b") {
  return (
    '<button class="' +
    cls +
    '" data-save="' +
    kind +
    '" data-key="' +
    esc(key) +
    '" data-title="' +
    esc(title) +
    '">' +
    (saved(kind, key) ? "Unsave" : kind === "a" ? "Save answer" : "Save") +
    "</button>"
  );
}
function save(kind, key, title) {
  if (saved(kind, key)) {
    state.saved = state.saved.filter((x) => !(x.kind === kind && x.key == key));
    toast("Removed from Saved");
  } else {
    state.saved.unshift({
      key,
      kind,
      title,
      when: date(),
      answer: kind === "a" ? chat.find((x) => x.key === key) : undefined,
    });
    toast("Saved");
  }
  sync();
  render(true);
}
function savedPage() {
  const f = filters.sf || "all",
    items = visibleSaved().filter((x) => x.kind === f || f === "all");
  let gallery = $(".gal"),
    tile = $(".tile", gallery),
    answer = $$(".tile", gallery)[1];
  gallery.replaceChildren();
  for (let x of items) {
    let a = x.kind === "a",
      n = (a ? answer : tile).cloneNode(true);
    n.href = a
      ? "#Ask"
      : x.kind === "p"
        ? "#PerkDetail/" + x.key
        : "#Offer/" + x.key;
    if (a) {
      txt(".col > span", brandReply(x.answer?.text)?.slice(0, 120), n);
      handle(n, () => {
        chat = [x.answer];
        expireChat();
        go("Ask");
      });
    } else
      $("img", n).src = asset(
        pictures[(x.kind === "p" ? perk(x.key) : base[x.key])?.cat || "dining"],
      );
    txt("h3", x.kind === "o" ? shopName(x.title) : x.title, n);
    txt(
      ".sm.t2",
      { a: "Answer", p: "Perk", o: "Place" }[x.kind] + " · " + fmt(x.when),
      n,
    );
    let section = document.createElement("section");
    section.className = "col gap";
    section.append(n);
    section.insertAdjacentHTML(
      "beforeend",
      saveButton(x.kind, x.key, x.title, "lk sm"),
    );
    gallery.append(section);
  }
  if (!items.length)
    gallery.innerHTML = "<p>Nothing saved in this category yet.</p>";
  gallery.nextElementSibling?.remove();
}
function alerts() {
  const list = [];

  if (s.n2 !== false)
    for (let p of nearbyPlaces()
      .filter((x) => x.match && !state.muted?.[x.match.card])
      .slice(0, Number(s.mx || 2)))
      list.push({
        kind: "o",
        title: shopName(p.name),
        sub:
          (p.match.sample ? "Sample · " : "Check eligibility · ") +
          p.match.short +
          " · " +
          p.distance,
        cat: p.cat,
        to: "Offer/" + p.i,
      });
  if (s.n4 !== false)
    for (const b of myPerks()
      .filter(
        (b) =>
          !state.muted?.[b.card] &&
          !state.inactive[b.card] &&
          (!b.sample || b.id === "lounge"),
      )
      .slice(0, 3))
      list.push({
        kind: "c",
        title: b.title,
        sub: (b.sample ? "Sample · " : "") + b.short,
        to: "PerkDetail/" + b.id,
        cat: b.cat,
      });
  return list;
}
function alertPage() {
  let arr = alerts().filter(
    (a) => !filters.af || filters.af === "all" || filters.af === a.kind,
  );
  txt(".page header p", "Nearby matches and benefits from your cards.");
  $$(".page section")
    .slice(1)
    .forEach((n) => n.remove());
  txt(".page section h2", "Today");
  html(
    ".page section .list",
    arr
      .map((a) =>
        row(
          a.title,
          a.sub,
          a.to,
          a.cat,
          state.read?.includes(a.to) ? "" : "New",
        ),
      )
      .join("") || "<p>No alerts in this category.</p>",
  );
  named("Mark all read", () => {
    state.read = alerts().map((a) => a.to);
    sync();
    render(true);
  });
  for (let n of $$(".page .list a"))
    n.onclick = () => {
      (state.read ??= []).push(n.hash.slice(1));
      sync();
    };
}
function searchPage() {
  let inp = $("#srch"),
    output = $(".modal > .col");
  inp.value = "";
  inp.placeholder = "Search perks, places and cards";
  anchor(".modal a", previous);
  function run() {
    let q = redact(inp.value),
      bs = myPerks()
        .filter((b) =>
          matches(
            [
              b.title,
              b.short,
              b.cat,
              t(b.title),
              t(b.short),
              t(categories[b.cat] || ""),
              card(b.card).name,
            ].join(" "),
            q,
          ),
        )
        .slice(0, 4);
    let points = nearbyPlaces(true)
      .filter((p) =>
        matches([p.name, tamilShop(p.name), p.local, t(p.local)].join(" "), q),
      )
      .slice(0, 4);
    output.innerHTML =
      "<section><h3>Perks and places</h3>" +
      bs
        .map((b) =>
          row(b.title, card(b.card).name, "PerkDetail/" + b.id, b.cat),
        )
        .join("") +
      points.map(placeRow).join("") +
      "</section><section><h3>Cards</h3>" +
      searchCards(q)
        .slice(0, 5)
        .map((c) => cardRow(c))
        .join("") +
      "</section>" +
      btn(
        q ? "Ask about “" + q.slice(0, 40) + "”" : "Ask Perkpath",
        "asksearch",
      );
    if (q)
      output.insertAdjacentHTML(
        "afterbegin",
        [
          "Main",
          "Nearby",
          "Perks",
          "Wallet",

          "Saved",
          "SettingsProfile",
          "SettingsLook",
          "Help",
          "Alerts",
        ]
          .filter((k) => matches(k, q))
          .map((k) => link(k, k, "lk"))
          .join(""),
      );
    named($("[data-do=asksearch]").textContent, () => ask(q), output);
  }
  inp.oninput = run;
  inp.onkeydown = (e) => {
    if (e.key === "Enter") $("a,button", output)?.click();
  };
  run();
  inp.focus();
}
function expireChat() {
  clearTimeout(expiry);
  clearTimeout(warning);
  if (s.tt !== "n" && chat.length)
    warning = setTimeout(
      () => {
        if (chat.length)
          toast(
            "This chat clears in one minute. Save any answers you want to keep.",
          );
      },
      (Number(s.tt) - 1) * 60000,
    );
  if (s.tt !== "n" && chat.length)
    expiry = setTimeout(
      () => {
        chat = [];
        if (route === "Ask") go("Cleared");
      },
      Number(s.tt) * 60000,
    );
}
function chatEnabled() {
  return auth.chat && s.localChat !== false;
}
async function respondSocially(entry) {
  const history = chat
    .filter((e) => e.social && !e.pending)
    .slice(-3)
    .map((e) => ({ q: e.q, text: e.text }));
  const fallback = entry.text;
  entry.pending = true;
  entry.text = "…";
  appendTurn(entry);
  let answer;
  try {
    const result = await post("chat", {
      question: entry.q,
      language: entry.language,
      history,
    });
    const t = result.answer
      ?.replace(
        /\s*(?:let me know if (?:you|there)|is there anything else|feel free to ask).*/i,
        "",
      )
      .trim();
    if (
      t &&
      (entry.language === "ta"
        ? /[\u0b80-\u0bff]/.test(t)
        : !/[\u0b80-\u0bff]/.test(t)) &&
      !/(.{10,})\s*\1/i.test(t)
    )
      answer = t;
  } catch {}
  if (!chat.includes(entry)) return;
  entry.text = brandReply(answer || fallback);
  entry.pending = false;
  const node = document.getElementById("reply-" + entry.key);
  if (node) {
    node.textContent = entry.text;
    node.classList.remove("thinking");
  }
}
function appendTurn(entry) {
  const matchedBenefit = perk(entry.bid);
  const matchedCard = matchedBenefit && card(matchedBenefit.card);
  if (!entry.merchant && matchedCard && entry.text?.startsWith(matchedCard.name + " · ")) {
    entry.text = friendlyBenefit({benefit:matchedBenefit,cardName:matchedCard.name,language:entry.language,money,translate:t});
  }
  const correction = normalizeQuestion(entry.q);
  const original = entry.q.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s₹.]/gu," ").replace(/\s+/g," ").trim();
  if (correction !== original && /grocery|cashback|restaurant|movie|petrol|lounge|book/.test(correction)) {
    const intro = entry.language === "ta" ? `“${correction}” என்று புரிந்துகொண்டேன்.` : entry.language === "tl" ? `“${correction}”-nu purinjukitten.` : `I understood that as “${correction}”.`;
    entry.text = intro + "\n\n" + entry.text;
  }
  chat.push(entry);
  expireChat();
  go("Ask");
  requestAnimationFrame(() => {
    const input = $("#askbox");
    input?.focus({ preventScroll: true });
  });
}
async function ask(raw, chosen, action = "") {
  let q = redact(raw || "").slice(0, 450);
  if (!q) {
    go("Ask");
    $("#askbox")?.focus();
    return;
  }
  const last = chat.at(-1),
    priv = q.includes("[removed]");
  const language =
    (action || /^[₹0-9., ]+$/.test(q)) && last?.language
      ? last.language
      : detectLanguage(q);
  const say = (en, ta, tl) =>
    language === "ta" ? ta : language === "tl" ? tl : en;
  const normalized = normalizeQuestion(q, [...wallet().map(c=>c.name), ...myPerks().map(b=>b.title), ...base.map(p=>p.name)]);
  const merchant = base.find(p => normalized.includes(normalizeQuestion(p.name)));
  const topic = [
    "dining",
    "movies",
    "books",

    "lounge",
    "fuel",
    "forex",
  ].includes(action)
    ? action
    : chosen?.cat || category(normalized) || merchant?.cat;
  const specified = wallet().find((c) => norm(normalized).includes(norm(c.name)));
  const target =
    (route === "Ask" && card(id)) ||
    specified ||
    (last?.target && topic && card(last.target));
  const candidates = myPerks(target?.id).filter((b) => !state.inactive[b.card] && (!/cashback/.test(normalized) || /cashback/i.test(b.title + " " + b.short)));
  const wantsBranches = action === "merchant_near" || /\b(?:nearest|nearby|branches|branch|directions|closest|pakkathula|pakkathil|arugil)\b|அருகி|கிளை|வழிகாட்டு/.test(normalized);
  const merchantName = /zaitoon/.test(normalized) ? "Zaitoon" : /\ba2b\b|adyar ananda bhavan/.test(normalized) ? "A2B" : wantsBranches ? last?.merchant : null;
  if (!priv && merchantName) {
    const pattern = merchantName === "Zaitoon" ? /zaitoon/i : /a2b|ananda bhavan/i;
    const places = nearbyPlaces(true).filter(p=>pattern.test(p.name));
    const bid = merchantName === "Zaitoon" ? "dinner" : "tiffin";
    const benefit = candidates.find(b=>b.id===bid);
    const entry = merchantConversation({key:"a"+Date.now(),language,name:merchantName,benefit,card:benefit ? card(benefit.card) : null,places:wantsBranches ? places.slice(0,3).map(p=>p.i) : [],reply:merchantReply,money});
    if (wantsBranches) entry.text = say(`Here are the nearest ${merchantName} branches for your selected area. Open a branch for directions and offer details.`, `நீங்கள் தேர்ந்தெடுத்த பகுதிக்கு அருகிலுள்ள ${merchantName} கிளைகள் இங்கே. வழிகாட்டுதலுக்கும் சலுகை விவரங்களுக்கும் ஒரு கிளையைத் திறக்கவும்.`, `Unga selected area-ku pakkathula irukkura ${merchantName} branches inga. Directions, offer details paaka oru branch open pannunga.`);
    if (wantsBranches && !places.length) entry.text = say(
      `I don’t have a nearby ${merchantName} branch to show yet. Choose an area or turn on GPS in Nearby, and we can look again.`,
      `அருகிலுள்ள ${merchantName} கிளையை இன்னும் காட்ட முடியவில்லை. அருகில் பக்கத்தில் ஒரு பகுதியைத் தேர்ந்தெடுக்கவும் அல்லது GPS-ஐ இயக்கவும். பிறகு மீண்டும் பார்க்கலாம்.`,
      `Pakkathula ${merchantName} branch innum kaata mudiyala. Nearby-la area choose pannunga illa GPS on pannunga. Apram thirumba paakalaam.`,
    );
    entry.q = q;
    appendTurn(entry);
    return;
  }
  const clean = q.toLowerCase().replace(/[?.!]+$/, "");
  const found =
    areas.find(([name]) => name.toLowerCase() === clean || t(name) === clean) ||
    areas.find(
      ([name]) =>
        name.length >= 5 &&
        (clean.includes(name.toLowerCase()) || clean.includes(t(name))),
    );
  const cashback = /cashback/.test(normalized) ? candidates.filter(b => /cashback/i.test(b.title + " " + b.short)) : [];
  const plan =
    priv || chosen
      ? {}
      : conversation({
          q: action ? q : normalized,
          language,
          last,
          cat: topic,
          target,
          benefits: candidates,
          cards: wallet(),
          area: area(),
          location: found?.[0],
          action,
          history: chat,
          money,
        });
  if (!priv && cashback.length && (!topic || topic === "shopping")) {
    appendTurn({key:"a"+Date.now(),q,language,kind:"AskUnsure",places:[],bid:cashback[0].id,text:cashback.map(b=>card(b.card).name+" · "+(language === "ta" ? t(b.title) : b.title)+". "+(language === "ta" ? t(b.terms) : b.terms)).join("\n\n")});
    return;
  }
  if (plan.text) {
    const replyEntry = {
      key: "a" + Date.now(),
      q,
      language,
      kind: "AskUnsure",
      places: [],
      ...plan,
      brief: !plan.bid,
    };
    if (plan.generate && chatEnabled()) return respondSocially(replyEntry);
    appendTurn(replyEntry);
    return;
  }
  const cat = plan.cat || topic;
  let b =
    chosen ||
    candidates.find((p) => norm(normalized).includes(norm(p.title))) ||
    candidates.find((p) => p.cat === cat) ||
    candidates.find((p) =>
      q
        .split(/\W+/)
        .some(
          (x) =>
            x.length > 4 && p.terms.toLowerCase().includes(x.toLowerCase()),
        ),
    ) ||
    (target ? candidates[0] : null);
  let amount = Number(
    q
      .replaceAll(",", "")
      .match(/(?:under|below|₹|rs\.?|budget)\s*(\d+)/i)?.[1] || Infinity,
  );
  const areaMatch = found || areas.find((a) => a[0] === plan.location);
  if (!Number.isFinite(amount) && last?.cat === cat && last.amount)
    amount = last.amount;
  let points = nearbyPlaces(true).filter(
    (p) =>
      p.cat === cat &&
      (!merchant || normalizeQuestion(p.name).includes(normalizeQuestion(merchant.name))) &&
      p.min <= amount &&
      (!filters.vg || p.veg || cat !== "dining"),
  );
  if (areaMatch) {
    const origin = areaMatch.slice(1);
    const rank = (p) => {
      const d = km(p.xy, origin);
      return d + (p.match && d <= 5 ? -5 : 0);
    };
    points.sort((p, r) => rank(p) - rank(r));
  }
  const offset = plan.more && last?.cat === cat ? (last.offset || 0) + 3 : 0;
  const names = new Set();
  const unique = points.filter((p) => {
    const name = norm(p.name);
    if (names.has(name)) return false;
    names.add(name);
    return true;
  });
  const start = offset >= unique.length ? 0 : offset;
  let picks = unique.slice(start, start + 3);
  if (picks.length && !chosen && !target && !/cashback/.test(normalized))
    b = picks.find((p) => p.match)?.match || null;
  if (b?.id === "dinner" && amount <= 500) b = null;
  const tamil = language === "ta",
    mix = language === "tl";
  let text = b
    ? card(b.card).name + " · " + b.title + ". " + b.terms
    : "Let’s check that together. I don’t have a confirmed match on your current cards yet. Which merchant or card would you like me to look at?";
  if (picks.length && !b)
    text =
      "I found a few places you could try. I don’t have a confirmed discount for them on your current cards, but we can check a specific place or another card. Which would you prefer?";
  if (b?.id === "lounge")
    text =
      "Sample wallet · " +
      (2 - (state.used || 0)) +
      " lounge visits left based on the visits you marked. Confirm the actual balance with the issuer.";
  if (tamil || mix)
    text = localReply(
      language,
      b,
      priv,
      2 - (state.used || 0),
      picks.length > 0,
    );
  else if (b?.id === "books")
    text =
      "The sample SBI Student Plus offer gives 5% in reward points on eligible book purchases. There’s no instant discount. Check whether the bookstore qualifies before paying.";
  if (b) text = friendlyBenefit({benefit:b,cardName:card(b.card).name,language,money,translate:t});
  if (!priv && b?.id === "books" && /₹|rs\.?|points|புள்ளி/i.test(q)) {
    const bill = Number(
      q.replaceAll(",", "").match(/\d+(?:\.\d+)?(?![\d%])/)?.[0],
    );
    if (bill) text = benefitReply(b.id, bill, money, say);
  }
  if (!priv && cat === "groceries") {
    // Department-store points are not proof of grocery eligibility.
    if (b?.id === "rewards") b = null;
    if (!b) b = candidates.find(p=>p.cat === "groceries" && p.id !== "rewards");
    text = b ? say(
      `Looking for grocery savings? Your ${card(b.card).name} has ${b.title.toLowerCase()}. ${b.short}. ${b.terms} Want to check a particular supermarket or bill amount?`,
      `மளிகைச் செலவில் சேமிக்க வேண்டுமா? உங்கள் ${card(b.card).name} அட்டையில் ${t(b.title)} உள்ளது. ${t(b.short)}. ${t(b.terms)} எந்தக் கடையில் வாங்கப் போகிறீர்கள்?`,
      `Grocery-la save pannanuma? Unga ${card(b.card).name} card-la ${b.title} irukku. ${b.short}. ${b.terms} Endha supermarket-la vaanga poreenga?`,
    ) : say(
      `Looking for grocery offers? I can help with that. I don’t have a confirmed grocery discount or cashback offer on your current cards. Department-store rewards may have different eligibility, so I won’t count those as a grocery offer. Tell me your supermarket or add another card to check.`,
      `மளிகைச் சலுகைகள் வேண்டுமா? உங்கள் தற்போதைய அட்டைகளில் மளிகைக்கான தள்ளுபடியோ பணத்திருப்போ உறுதியாகக் கிடைக்கவில்லை. பல்பொருள் அங்காடிப் புள்ளிகளுக்கான விதிகள் வேறாக இருக்கலாம். நீங்கள் வாங்கும் கடையின் பெயரைச் சொல்லுங்கள் அல்லது வேறு அட்டையைச் சேர்த்துப் பார்க்கலாம்.`,
      `Grocery offers venuma? Unga current cards-la confirmed grocery discount illa cashback innum kidaikkala. Department-store points-ku eligibility vera irukkalaam. Endha supermarket-nu sollunga, illa vera card add panni check pannalaam.`,
    );
  }
  if (s.mw === false && tamil)
    text = text
      .replace(/cashback/gi, "பணத்திருப்பு")
      .replace(/claim/gi, "இழப்பீட்டுக் கோரிக்கை")
      .replace(/surcharge/gi, "கூடுதல் கட்டணம்");
  if (priv) {
    if (!tamil && !mix)
      text =
        "I removed sensitive details. Please ask again using only the product name.";
    b = null;
    picks = [];
  }
  if (
    !priv &&
    picks.length &&
    (plan.placeRequest || plan.more || areaMatch || Number.isFinite(amount))
  ) {
    const where = areaMatch?.[0] || area();
    const intro = say(
      "Here are " +
        (start ? "more " : "") +
        "places near " +
        where +
        ". Check with the venue before ordering.",
      t(where) + " அருகிலுள்ள இடங்கள் இங்கே. சலுகையை கடையில் உறுதி செய்யுங்கள்.",
      where +
        " pakkathula indha places paarunga. Offer irukka-nu confirm pannunga.",
    );
    text = intro + (b ? "\n" + text : "");
  }
  let entry = {
    key: "a" + Date.now(),
    q,
    text,
    language,
    cat,
    bid: b?.id,
    location: areaMatch?.[0],
    offset: start,
    amount: Number.isFinite(amount) ? amount : null,
    places: picks.map((p) => p.i),
    kind: priv
      ? "Redacted"
      : tamil || mix
        ? "AskTamil"
        : picks.length
          ? "AskFood"
          : "AskUnsure",
  };
  if (!priv) entry.options = nextChoices(entry);
  appendTurn(entry);
}
function askPage() {
  if (!chat.length) {
    txt(
      ".page h1",
      id && card(id) ? "Ask about " + card(id).name : "What do you want to do?",
    );
    txt(
      ".page h1+p",
      chatEnabled()
        ? "Chat in English, Tamil or Tanglish. Perkpath’s server handles open-ended chat in memory."
        : "Ask in English, Tamil or Tanglish.",
    );
    $(".page .list")?.closest("section")?.remove();
    return;
  }
  let bubble = $("article", template("1_10")),
    composer = $(".page .composer").parentElement;
  let wrap = document.createElement("div");
  wrap.className = "col thread";
  wrap.innerHTML =
    '<div class="row wrap"><span class="sm t2 g">Private chat · ' +
    (s.tt === "n" ? "Clears on close" : "Clears after " + s.tt + " minutes") +
    "</span>" +
    btn("New chat", "clearChat", "lk sm") +
    "</div>";
  for (const entry of chat) {
    let a = bubble.cloneNode(true),
      user = bubble.previousElementSibling.cloneNode(true);
    user.textContent = entry.q;
    const lang = entry.language || detectLanguage(entry.q);
    const label = (en, ta, tl) =>
      s.lang === "ta" || lang === "ta" ? ta : lang === "tl" ? tl : en;
    user.lang = a.lang = label("en", "ta", "ta-Latn");

    let b = perk(entry.bid),
      body = $(".g", a),
      places = entry.places?.map((i) => base[i]) || [];
    let ps = places
      .map(
        (p) =>
          '<a class="box tile mini col" href="#Offer/' +
          p.i +
          '"><img src="' +
          asset(pictures[p.cat]) +
          '" alt=""><span class="pad"><h3>' +
          esc(shopName(p.name)) +
          '</h3><p class="sm t2">' +
          esc(s.lang === "ta" ? t(p.local) : p.local) +
          " · " +
          km(
            p.xy,
            areas.find((a) => a[0] === entry.location)?.slice(1) || center(),
          ).toFixed(1) +
          label(" km", " கி.மீ.", " km") +
          "</p></span></a>",
      )
      .join("");
    body.innerHTML =
      '<p class="terms">' +
      esc(brandReply(entry.text)) +
      "</p>" +
      (ps ? '<div class="askplaces">' + ps + "</div>" : "") +
      (b && card(b.card)
        ? '<div class="col box pad gap"><h3>' +
          esc(card(b.card).name) +
          '</h3><div class="row wrap">' +
          link(
            label("See terms", "விதிகளைப் பார்க்க", "Terms paarunga"),
            "PerkDetail/" + b.id,
            "lk",
          ) +
          (card(b.card).url
            ? '<a class="lk" target="_blank" rel="noopener" href="' +
              esc(card(b.card).url) +
              '">' +
              label("Official site", "அதிகாரப்பூர்வ இணையதளம்", "Official site") +
              " ↗</a>"
            : "") +
          "</div></div>"
        : "") +
      '<div class="row wrap">' +
      saveButton("a", entry.key, entry.q, "b q") +
      link(
        label("Something’s wrong", "பிழையைத் தெரிவிக்க", "Thappu irukka?"),
        "ReportIssue/" + entry.key,
        "b q",
      ) +
      "</div>";
    const answerNode = $(".terms", body);
    answerNode.id = "reply-" + entry.key;
    answerNode.setAttribute("aria-live", "polite");
    if (entry.pending) answerNode.classList.add("thinking");
    const saveControl = $("[data-save]", a);
    saveControl.textContent = saved("a", entry.key)
      ? label("Unsave", "சேமிப்பிலிருந்து நீக்கு", "Remove pannunga")
      : label("Save answer", "பதிலைச் சேமி", "Save pannunga");
    if (entry.brief) saveControl.parentElement.remove();
    if (entry.link)
      body.insertAdjacentHTML(
        "beforeend",
        link(
          entry.link === "Wallet"
            ? label("Open wallet", "அட்டைகளைப் பார்க்க", "Wallet paarunga")
            : label("View card", "அட்டையைப் பார்க்க", "Card paarunga"),
          entry.link,
          "lk",
        ),
      );
    if (entry === chat.at(-1) && entry.options?.length) {
      const suggestions = document.createElement("div");
      suggestions.className = "row wrap quickReplies";
      for (const option of entry.options) {
        const chip = document.createElement("button");
        chip.className = "chip";
        chip.type = "button";
        chip.textContent = s.lang === "ta" && !entry.merchant ? tamilChoice(option) : option.label;
        handle(chip, () => {
          if (option.id === "compare_cards") return go("Compare");
          ask(chip.textContent, null, option.id);
        });
        suggestions.append(chip);
      }
      body.append(suggestions);
    }
    wrap.append(user, a);
  }
  composer.classList.add("threadComposer");
  wrap.append(composer);
  wrap.setAttribute("role", "log");
  $(".page").replaceChildren(wrap);
  if (chat.length > 1) {
    const latest = composer.previousElementSibling.previousElementSibling;
    requestAnimationFrame(() => latest.scrollIntoView({ block: "start" }));
  }
}
function download(data, name = "perkpath.json") {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    data instanceof Blob
      ? data
      : new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function docs(action, key, value) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("pp-papers", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("docs");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result,
        store = db.transaction("docs", "readwrite").objectStore("docs"),
        k = profileKey() + "/" + key;
      const r = action === "put" ? store.put(value, k) : store[action](k);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      db.close();
    };
  });
}
function chooseFile(f, photo = false) {
  let input = document.createElement("input");
  input.type = "file";
  input.accept = photo
    ? "image/png,image/jpeg"
    : "application/pdf,image/png,image/jpeg";
  input.onchange = async () => {
    let file = input.files[0];
    if (!file) return;
    if (
      file.size > (photo ? 800000 : 8000000) ||
      !input.accept.includes(file.type)
    )
      return toast(
        photo
          ? "Use a JPG or PNG under 800 KB."
          : "Choose a PDF, JPG or PNG under 8 MB.",
      );
    await f(file);
  };
  input.click();
}

function digits(parent, oninput) {
  let boxes = $$('input[maxlength="1"]', parent);
  boxes.forEach((box, i) => {
    box.value = "";
    box.autocomplete = "off";
    box.oninput = () => {
      box.value = box.value.replace(/\D/g, "");
      if (box.value) boxes[i + 1]?.focus();
      oninput(boxes.map((n) => n.value).join(""));
    };
    box.onkeydown = (e) => {
      if (e.key === "Backspace" && !box.value) boxes[i - 1]?.focus();
    };
    box.onpaste = (e) => {
      e.preventDefault();
      let v = e.clipboardData.getData("text").trim();
      if (!/^\d{6}$/.test(v)) return toast("Only six digits are accepted.");
      boxes.forEach((n, j) => (n.value = v[j]));
      oninput(v);
      boxes[5].focus();
    };
  });
}
function switchProfile(next) {
  if ((user?.id || null) === (next?.id || null)) return;
  const prefs = {
    lang: s.lang,
    l: s.l,
    al: s.al,
    theme: s.theme,
    fd2: s.fd2,
    ts: s.ts,
  };
  clearPending();
  stopWatch();
  gps = null;
  pin = null;
  geoMsg = "";
  chat = [];
  filters = {};
  clearTimeout(expiry);
  clearTimeout(warning);
  tourStep = null;
  user = next;
  account = user?.email || null;
  localStorage.removeItem("pp-guest");
  const first = !localStorage.getItem(profileKey());
  state = loadProfile();
  s = state.cfg;
  if (first && !next?.user_metadata?.perkpath_profile) Object.assign(s, prefs);
  if (user) sync();
  history.replaceState(null, "", user ? (state.hasCompletedSetup ? "#Main" : "#SetupLanguage") : "#SignIn");
  render();
}
async function logout() {
  if (user) {
    try {
      sync();
      await cloudProfile?.flush();
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) throw error;
      switchProfile(null);
    } catch {
      toast(
        s.lang === "ta"
          ? "வெளியேற முடியவில்லை. மீண்டும் முயலுங்கள்."
          : "Couldn’t sign out. Please try again.",
      );
    }
  } else {
    localStorage.removeItem("pp-guest");
    clearPending();
    stopWatch();
    gps = null;
    chat = [];
    go("SignIn");
  }
}
function signin() {
  if (["SignIn", "SignInCode", "Mismatch"].includes(route)) {
    disposeLogin = mountLogin({
      config: auth.supabase,
      supabase,
      host: app,
      verify: route !== "SignIn",
      ta: s.lang === "ta",
      failed: identity.failed,
      go,
      guest: () => {
        clearPending();
        localStorage.setItem("pp-guest", "1");
        sync();
        go("SetupLanguage");
      },
      signedIn: switchProfile,
    });
    if (user && previewStart) {
      const form = $(".authForm");
      form.innerHTML =
        btn(
          (s.lang === "ta" ? "தொடரவும் · " : "Continue as ") + account,
          "resumeSetup",
          "b p lg",
        ) + btn("Sign out", "logout", "b q lg");
      handle($('[data-do="resumeSetup"]', form), () => go("SetupLanguage"));
    }
    identity.failed = false;
    return;
  }
  if (setupSteps.includes(route)) {
    const panel = $("section > .col:has([aria-label^='Step '])");
    const actions = panel.lastElementChild;
    const scroll = document.createElement("div");
    scroll.className = "setupScroll";
    actions.classList.add("setupActions");
    panel.classList.add("setupPanel");
    panel.parentElement.parentElement.classList.add("setupFrame");
    while (panel.firstChild !== actions) scroll.append(panel.firstChild);
    panel.prepend(scroll);
  }
  if (route === "SetupLanguage")
    anchor('a[href="#SignInCode"]', user ? "SettingsProfile" : "SignIn");
  if (user)
    for (const a of $$('a[href="#SignIn"]')) a.href = "#SettingsProfile";
  if (route === "SetupCards") {
    let input = $("input"),
      list = $("[data-act=t_c1]").parentElement;
    input.value = "";
    input.placeholder = "Search banks and cards";
    const show = () => {
      list.innerHTML =
        searchCards(input.value)
          .slice(0, 18)
          .map((c) => cardRow(c, true))
          .join("") || link("Add an unlisted card", "AddCardMissing");
      list.classList.add("pick");
      for (let n of $$("[data-cid]", list))
        handle(n, () => {
          let cid = n.dataset.cid;
          state.cards = state.cards.includes(cid)
            ? state.cards.filter((x) => x !== cid)
            : [...state.cards, cid];
          sync();
          show();
        });
      txt(".setupActions .b.p", "Continue");
    };
    input.oninput = show;
    show();
  }
  if (route === "SetupPlace") {
    const picker = $("[data-act=set_loc_campus]");
    picker.removeAttribute("data-act");
    picker.dataset.do = "areas";
    picker.dataset.ariaPressed = "loc_home";
    picker.setAttribute("aria-haspopup", "dialog");
    txt(
      "b",
      setupLocation === "home"
        ? "Choose area · " + (areas[s.area]?.[0] || "Choose area")
        : "Choose area",
      picker,
    );
    txt(".t2", "Pick any Chennai neighbourhood.", picker);
    const off = $("[data-act=set_loc_off]");
    off.dataset.act = "set_loc_none";
    off.dataset.ariaPressed = "loc_none";
    $(".setupFrame > section > .row .lk")?.remove();
    // Preserve the layout space while removing radius controls from view and focus.
    const radiusSection = $('[data-act="set_rad_a"]')?.closest(".col");
    if (radiusSection) {
      radiusSection.style.visibility = "hidden";
      radiusSection.inert = true;
      radiusSection.setAttribute("aria-hidden", "true");
    }
    const next = $(".setupActions .b.p");
    if (!setupLocation || (setupLocation === "live" && !gps)) {
      next.removeAttribute("href");
      next.setAttribute("aria-disabled", "true");
      next.setAttribute("role", "button");
    }
    if (setupLocation === "live" && locating)
      txt(".t2", geoMsg, $("[data-act=set_loc_live]"));
  }
  if (route === "SetupTaste") {
    let n = $("[data-act=t_sem]");
    if (n) txt("p", "Prioritise airport benefits on Today.", n.parentElement);
  }
  if (route === "SetupDone") {
    localStorage.setItem("pp-onboarded-" + (user?.id || "guest"), "1");
    if (!state.hasCompletedSetup) {state.hasCompletedSetup = true; sync();}
    txt("h1", "You have " + myPerks().length + " perks");
    txt(
      "h1+p",
      "Explore your cards, find places across Chennai and check benefit terms.",
    );
    txt('a[href="#Perks"]', "See all perks");
    $('a[href="#Perks"]').addEventListener("click", () =>
      sessionStorage.removeItem(tourRequest),
    );
    txt('a[href="#Main"]', "Open Today");
    handle($('a[href="#Main"]'), () => {
      if (!state.hasCompletedTour) tourStep = 0;
      sessionStorage.removeItem(tourRequest);
      go("Main");
    });
  }
}
function settings() {
  const main = $(".page nav + .col"),
    sections = $$("section", main);
  if (route === "Menu") {
    for (let [i, v] of [
      state.cards.length + " cards",
      visibleSaved().length + " saved",
    ].entries())
      $$(".page .li p")[i].textContent = v;
    $(".page .tag")?.remove();
    named("Sign out", logout);
  }
  if (route === "SettingsProfile" || route === "DeleteAccount") {
    $("#nm").value = state.name;
    $("#cl").value = state.nick;
    $("#em").value = account || state.email || "";
    $("#em").placeholder = "Optional contact email";
    $("#em").readOnly = !!account;
    for (let k of ["in", "yr", "hs"]) $("#" + k).parentElement.remove();
    named("Save changes", () => {
      state.nameEntered = true;
      state.name = redact($("#nm").value).slice(0, 50);
      state.nick = redact($("#cl").value).slice(0, 30);
      state.email = $("#em").value;
      sync();
      render(true);
      toast("Changes saved");
    });
    named("Undo changes", () => render(true));
    named("Sign out", logout);
    named("Change photo", () =>
      chooseFile((f) => {
        let r = new FileReader();
        r.onload = () => {
          state.photo = r.result;
          sync();
          render(true);
        };
        r.readAsDataURL(f);
      }, true),
    );
    named("Remove", () => {
      delete state.photo;
      sync();
      render(true);
    });
    if (account) {
      $(".page h1").insertAdjacentHTML(
        "afterend",
        '<div class="row wrap"><span class="profileEmail">' +
          esc(account) +
          "</span>" +
          link("Set up preferences", "SetupLanguage", "lk") +
          "</div>",
      );
    } else
      $(".page h1").insertAdjacentHTML(
        "afterend",
        '<div class="row wrap">' +
          link("Sign in", "SignIn", "lk") +
          link("Set up preferences", "SetupLanguage", "lk") +
          "</div>",
      );
    if (route === "DeleteAccount") {
      txt(
        ".modal p",
        user ? "This removes your Perkpath profile, cards, activity, saved items and preferences from your account and this device. Your next sign-in will start setup again." : "This removes your guest profile, cards, activity, saved items and preferences from this device. Your next visit will start setup again.",
      );
      txt(
        ".modal .note",
        user ? "Download a copy first. Your Google account will not be deleted." : "Download a copy first.",
      );
      named("Download first", () => download(state));
      let b = $(".modal button[disabled]");
      $("#dl").oninput = () => (b.disabled = $("#dl").value !== "DELETE");
      handle(b, async () => {
        await Promise.all(state.purchases.map((v) => docs("delete", v.id)));
        b.disabled = true;
        try {
          const deletedId = user?.id;
          // Finish older writes before clearing the remote profile so it cannot reappear.
          if (user) {
            await cloudProfile?.flush();
            const {error} = await supabase.auth.updateUser({data:{
              perkpath_profile:null, perkpath_onboarded:false,
            }});
            if (error) throw error;
            user.user_metadata = {...user.user_metadata, perkpath_profile:null, perkpath_onboarded:false};
          }
          localStorage.removeItem(profileKey());
          if (deletedId) localStorage.removeItem("pp-v2-user-" + deletedId);
          localStorage.removeItem("pp-onboarded-" + (deletedId || "guest"));
          localStorage.removeItem("pp-guest");
          sessionStorage.removeItem(tourRequest);
          clearPending();
          stopWatch();
          gps = pin = null;
          chat = [];
          filters = {};
          tourStep = null;
          clearTimeout(expiry);
          clearTimeout(warning);
          const appearance = {theme:s.theme,fd2:s.fd2};
          localStorage.setItem("pp-appearance",JSON.stringify(appearance));
          state = fresh(!user);
          Object.assign(state.cfg,appearance);
          state.hasCompletedSetup = state.hasCompletedTour = state.tourSeen = false;
          s = state.cfg;
          // Sign out directly. Normal logout persists the current profile.
          if (user) {
            const {error} = await supabase.auth.signOut({scope:"local"});
            if (error) throw error;
            switchProfile(null);
          } else go("SignIn");
        } catch {
          b.disabled = false;
          toast(s.lang === "ta" ? "சுயவிவரத்தை நீக்க முடியவில்லை. மீண்டும் முயலவும்." : "Couldn’t finish deleting your profile. Please try again.");
        }
      });
    }
  }
  if (route === "SettingsLanguage") {
    const answerOptions = $("[data-act=set_an_m]")?.closest(".li");
    if (answerOptions)
      answerOptions.innerHTML =
        '<span class="g"><h3>Answers</h3><p class="sm t2">Automatically matches each question in English, Tamil or Tanglish.</p></span>';
    $("[data-act=t_mw]")?.closest(".li")?.remove();
  }
  if (route === "SettingsTaste") {
    sections[2].classList.add("suggestions");
    sections[2].innerHTML =
      '<h2>Suggestions</h2><div class="row wrap">' +
      btn("Reset Today suggestions", "resetToday") +
      link("Choose area", "SettingsPlace") +
      "</div>";
    sections[3]?.remove();
  }
  if (route === "SettingsPlace") {
    const choose = $("button.b", main);
    choose.textContent = area() + " ▾";
    handle(choose, areasDialog);
    choose.insertAdjacentHTML("afterend", btn("Don’t use a place", "noPlace"));
    handle($('[data-do="noPlace"]'), () => { setControl("loc", "none"); render(true); });
    const svg = $("svg.map", main);
    if (svg) svg.parentElement.parentElement.parentElement.remove();
    if (geoMsg)
      main.insertAdjacentHTML("beforeend", "<p>" + esc(geoMsg) + "</p>");
  }
  if (route === "SettingsAlerts") {
    const group = sections[0];
    $("[data-act=t_n1]")?.closest(".li")?.remove();

    for (let key of ["t_n5", "t_n3"])
      $("[data-act=" + key + "]", group)
        ?.closest(".li")
        .remove();
    let title = $("[data-act=t_n4]").closest(".li");
    txt("h3", "Card benefits", title);
    txt("p", "Show highlights from my wallet.", title);
    txt(
      "p",
      "Possible matches within your search radius.",
      $("[data-act=t_n2]").closest(".li"),
    );
    sections[2].innerHTML =
      "<h2>Where</h2><p>In-app alerts on this device. Check the Alerts tab for updates.</p>";
    $$(".li", sections[1])
      .slice(1)
      .forEach((n) => n.remove());
  }
  if (route === "SettingsAccess") {
    $("[data-act=set_ts_s]").closest(".li").classList.add("sizePicker");
    named("See all", () =>
      dialog(
        "Keyboard shortcuts",
        "<p>Ctrl or ⌘ + K &nbsp; Search</p><p>G then T &nbsp; Today</p><p>G then N &nbsp; Nearby</p><p>G then A &nbsp; Ask</p><p>Esc &nbsp; Close dialog</p>",
      ),
    );
  }
  if (route === "SettingsPrivacy") {
    replaceText(main, (t) =>
      t.replace(
        "Card, phone and Aadhaar numbers are taken out before anything is sent. Always on.",
        "Common number formats are masked. Keep personal details out of questions and documents.",
      ),
    );
    html(
      "tbody",
      [
        [
          "Card names, activity and saved items",
          user ? "Your account and this browser" : "This browser",
          "Until deleted",
        ],
        [
          "Unsaved chat",
          "Memory",
          s.tt === "n" ? "Until tab closes" : s.tt + " minutes",
        ],
        ["GPS location", "Memory", "While open"],
      ]
        .map(
          (r) => "<tr>" + r.map((x) => "<td>" + x + "</td>").join("") + "</tr>",
        )
        .join(""),
    );
    txt(
      "header p",
      user ? "Your wallet, preferences, saved items and activity sync with your account. Street detail loads public map tiles." : "Your wallet stays on this device. Street detail loads public map tiles.",
      main,
    );
    const row = $("[data-act=t_hi]", main).closest(".li");
    if (auth.chat) {
      txt("h3", "Conversational replies", row);
      txt(
        "p",
        "Perkpath’s server processes open-ended messages with up to three recent chat exchanges in memory. Turn off for browser-only small talk.",
        row,
      );
      const toggle = $("button", row);
      toggle.removeAttribute("data-act");
      toggle.removeAttribute("data-aria-checked");
      toggle.setAttribute("aria-label", "Conversational replies");
      toggle.setAttribute("aria-checked", String(chatEnabled()));
      handle(toggle, () => {
        s.localChat = !chatEnabled();
        sync();
        render(true);
      });
    } else row.remove();
    for (let n of $$(".li", main)) {
      if (n.textContent.includes("Clear now"))
        txt("p", chat.length + " questions in memory", n);
      if (n.textContent.includes("Delete files")) {
        const count = state.purchases.filter((x) => x.paper).length;
        if (!count) n.remove();
        else {
          txt("h3", "Legacy files", n);
          txt("p", count + " files", n);
        }
      }
    }
    named("Clear now", () => {
      chat = [];
      go("Cleared");
    });
    named("Download", () => download(state));
    named("Delete files", () =>
      confirmAction("Delete all legacy files from this browser?", async () => {
        for (let p of state.purchases) {
          await docs("delete", p.id);
          p.paper = false;
        }
        sync();
        render(true);
      }),
    );
  }
  if (route === "SettingsSecurity")
    main.innerHTML =
      '<h1>Sign-in and devices</h1><section class="col gap"><h2>Signed in on</h2><div class="li"><span class="g">' +
      esc(account || "Local guest profile") +
      '</span></div><p>' + (user ? 'Your wallet, preferences, saved items and activity sync with your account. Signing out keeps your saved profile.' : 'Your guest profile is saved on this browser.') + '</p>' +
      (account ? btn("Sign out", "logout") : link("Sign in", "SignIn")) +
      "</section>";
  if (route === "SettingsAbout")
    main.innerHTML =
      '<h1>About Perkpath</h1><section class="col gap"><h2>How answers are made</h2><p>Perkpath matches card products to issuer summaries and previously saved benefits. The sample wallet illustrates how offers work. Merchant listings do not confirm discounts.</p><h2>Terms of use</h2><p>Perkpath does not make payments or issue cards.</p><h2>Locations</h2><p>Map data © <a class="lk" href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a>, ODbL. GPS updates when permitted. Merchant listings are a snapshot and distances are straight-line estimates.</p>' +
      link("Privacy and data", "SettingsPrivacy", "lk") +
      '<a href="/font-licenses.txt" target="_blank" class="lk">Font licences</a></section>';
  if (route === "Help") {
    txt(".grid2 section:last-child .li:nth-child(2) h3", "Prepare a report");
    txt(
      ".grid2 section:last-child .li:nth-child(3) h3",
      "Add an unlisted card",
    );
    for (let [i, b] of $$(".hero button").entries())
      handle(b, () =>
        window.open(
          [
            "https://www.sbicard.com/",
            "https://www.idfcfirstbank.com/",
            "https://www.visa.co.in/support.html",
          ][i],
          "_blank",
          "noopener",
        ),
      );
    $("#hs").oninput = (e) =>
      $$("details").forEach(
        (d) => (d.hidden = !matches(d.textContent, e.target.value)),
      );
    txt(
      "details p",
      "Check the issuer’s official terms and ask the merchant to confirm eligibility. Contact your bank directly if a qualifying discount is missing.",
    );
    $$(".grid2 section:last-child .li p").forEach(
      (n, i) =>
        (n.textContent = [
          "Save a report on this device",
          "Prepare a report for download",
          "Add your card by name",
        ][i]),
    );
  }
  if (route === "ReportIssue") {
    const answer = chat.find(x => x.key === id) || state.saved?.find?.(x => x.key === id);
    if (answer) {
      const modal = $(".modal");
      modal.setAttribute("aria-label", "Answer Feedback");
      txt("h2", "Answer Feedback", modal);
      txt(".box h3", answer.q, modal);
      const reasons = ["Bad Tamil", "Inaccurate card info", "Wrong discount math", "Other"];
      $$(".chip",modal).forEach((n,i) => { if (reasons[i]) n.textContent = reasons[i]; else n.remove(); });
    }
    txt(".modal .box h3", answer ? answer.q : base[id] ? shopName(base[id].name) : "Perkpath");
    $(".modal .sw")?.parentElement.remove();
    txt(".modal .b.p", "Save report");
    anchor(".modal a[aria-label=Close]", previous);
    anchor(".modal .b.q.lg", previous);
    handle($(".modal .b.p"), () => {
      const issue = {
        date: date(),
        context: answer ? {key: answer.key, question: answer.q, response: answer.text} : base[id]?.name || previous,
        reason: $(".modal .chip[aria-pressed=true]")?.textContent,
        details: redact($("#ri").value),
      };
      state.reports.push(issue);
      sync();
      download(issue, "perkpath-report.json");
      go(previous);
      toast("Report saved on this device. No message sent.");
    });
  }
}

document.addEventListener("click", async (e) => {
  let n = e.target.closest("[data-do],[data-act],[data-save]");
  if (!n) {
    if (e.target.classList.contains("scrim"))
      $(
        '.modal a[aria-label=Close],.modal a[aria-label="மூடு"],.modal .b.q',
      )?.click();
    return;
  }
  if (n.dataset.act) return clickControl(n);
  if (n.dataset.save)
    return save(n.dataset.save, n.dataset.key, n.dataset.title);
  let [action, arg] = n.dataset.do.split(":");
  switch (action) {
    case "theme":
      setControl("theme", theme() === "dark" ? "light" : "dark");
      break;
    case "personal":
      confirmAction(
        "Start a personal wallet? This clears the sample profile and changes made in it, including your activity and saved items.",
        async () => {
          for (let p of state.purchases)
            if (p.paper) await docs("delete", p.id);
          reset(false);
          go("SetupLanguage");
        },
      );
      break;
    case "logout":
      logout();
      break;
    case "close":
      $("dialog")?.close();
      break;
    case "areas":
      areasDialog();
      break;
    case "area":
      chooseArea(Number(arg));
      break;
    case "gps":
      $("dialog")?.close();
      if (gps) {
        chooseArea(s.area);
      } else {
        s.nl = false;
        if (route === "NearbyOffer") go("Nearby");
        startWatch();
      }
      break;
    case "city":
    case "resetFilters":
      s.rad = "e";
      s.nl = false;
      filters = {};
      sync();
      if (route === "Nearby") render();
      else go("Nearby");
      break;
    case "recenter": {
      let p = map.getCenter();
      if (p.lat < 12.68 || p.lat > 13.36 || p.lng < 79.84 || p.lng > 80.38)
        return toast("Move the map back to Chennai.");
      s.rad = "c";
      chooseArea(s.area, [p.lat, p.lng]);
      if (route !== "Nearby") go("Nearby");
      break;
    }
    case "sort":
      filters.distance = !filters.distance;
      render(true);
      break;
    case "toggleMap":
      s.nl = !s.nl;
      sync();
      render();
      break;
    case "exclude":
      filters.excluded ??= [];
      filters.excluded = filters.excluded.includes(arg)
        ? filters.excluded.filter((x) => x !== arg)
        : [...filters.excluded, arg];
      n.setAttribute("aria-pressed", !filters.excluded.includes(arg));
      filterCount();
      break;

    case "clearChat":
      chat = [];
      expireChat();
      render();
      break;
    case "resetToday":
      s.alt = 0;
      s.ctx = "near";
      sync();
      toast("Reset suggestions");
      break;
    case "share":
      try {
        if (navigator.share)
          await navigator.share({ title: "Perkpath", url: location.href });
        else {
          await navigator.clipboard.writeText(location.href);
          toast("Link copied");
        }
      } catch {
        toast("Share cancelled or unavailable.");
      }
      break;
  }
});
let gTime = 0;
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("dialog") && $(".scrim")) {
    $(
      '.modal a[aria-label=Close],.modal a[aria-label="மூடு"],.modal .b.q',
    )?.click();
    return;
  }
  if ($("dialog")) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    searchReturn = {selector: 'a[href="#Search"]'};
    go("Search");
    return;
  }
  if (e.target.matches("input,textarea,select") || e.ctrlKey || e.metaKey)
    return;
  if (e.key === "g") gTime = Date.now();
  if (Date.now() - gTime < 1300 && ["t", "n", "a"].includes(e.key)) {
    go({ t: "Main", a: "Ask", n: "Nearby" }[e.key]);
    gTime = 0;
  }
});
supabase?.auth.onAuthStateChange((event, session) => {
  // Leave the SDK lock before re-rendering or starting another operation.
  if (
    event === "SIGNED_OUT" ||
    event === "SIGNED_IN" ||
    event === "INITIAL_SESSION"
  ) {
    const next = session?.user || null;
    setTimeout(() => switchProfile(next), 0);
  }
});
window.onhashchange = () => render();
mobile.onchange = () => render(true);
dev.onchange = () => {
  if (s.fd2) render(true);
};
document.onvisibilitychange = () => {
  if (document.hidden) stopWatch();
  else if (s.ul) startWatch();
};
window.onoffline = window.ononline = () => {
  if (route === "Main") render();
};
if (s.ul && (user || localStorage.getItem("pp-guest"))) startWatch();
render();

let searchReturn = null;
document.addEventListener("click", e => { const a=e.target.closest('a[href="#Search"]'); if(a) searchReturn={selector:a.id ? "#"+a.id : 'a[href="#Search"]'}; },true);
window.addEventListener("hashchange",()=>{if(location.hash!=="#Search" && searchReturn){$(searchReturn.selector)?.focus();searchReturn=null;}});
