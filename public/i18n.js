import { merchantTamil } from "./merchant-names.js";
import { tamil, cardSummaries } from "./tamil.js";
const names = new Map();
// Phonetic fallback for minor neighbourhoods without an established spelling in the glossary.
function phonetic(name, personal = false) {
  const vowels = {
    aa: "ஆா",
    ai: "ஐை",
    au: "ஔௌ",
    ee: "ஈீ",
    oo: "ஊூ",
    ou: "ஔௌ",
    a: "அ",
    e: "எெ",
    i: "இி",
    o: "ஒொ",
    u: "உு",
  };
  const consonants = {
    ch: "ச",
    sh: "ஷ",
    zh: "ழ",
    th: "த",
    dh: "த",
    ph: "ப",
    ng: "ங",
    bh: "ப",
    kh: "க",
    b: "ப",
    c: "க",
    d: "ட",
    f: "ஃப",
    g: "க",
    h: "ஹ",
    j: "ஜ",
    k: "க",
    l: "ல",
    m: "ம",
    n: "ன",
    p: "ப",
    q: "க",
    r: "ர",
    s: "ச",
    t: "ட",
    v: "வ",
    w: "வ",
    x: "க்ஸ",
    y: "ய",
    z: "ஜ",
  };
  return name.replace(/[a-z]+/gi, (word) => {
    let w = word.toLowerCase(),
      out = "";
    const common = {
      nagar: "நகர்",
      colony: "குடியிருப்பு",
      road: "சாலை",
      west: "மேற்கு",
      east: "கிழக்கு",
      south: "தெற்கு",
      north: "வடக்கு",
      new: "புதிய",
      old: "பழைய",
      layout: "மனைப்பிரிவு",
      extension: "விரிவாக்கம்",
      street: "தெரு",
      park: "பூங்கா",
      lake: "ஏரி",
      phase: "கட்டம்",
      puram: "புரம்",
      kuppam: "குப்பம்",
      pakkam: "பாக்கம்",
      pet: "பேட்டை",
    };
    if (personal) {
      if (Object.hasOwn(personNames, w)) return personNames[w];
      if (w.length === 1) return initials[w.charCodeAt(0) - 97];
      const suffix = w.match(/(?:kumar|priya|raj|lakshmi|krishna)$/)?.[0];
      if (suffix && w.length > suffix.length + 1)
        return phonetic(w.slice(0, -suffix.length), true) + personNames[suffix];
      w = w.replace(/^sri/, "sree");
    } else if (Object.hasOwn(common, w)) return common[w];
    while (w) {
      const take = (table) => {
        const key = table[w.slice(0, 2)] ? w.slice(0, 2) : w[0];
        if (!table[key]) return "";
        w = w.slice(key.length);
        return table[key];
      };
      const startsWithS = personal && w.startsWith("s");
      let c = take(consonants),
        v = take(vowels);
      if (startsWithS && c === "ச" && !v) c = "ஸ";
      if (c) out += (out === "" && c === "ன" ? "ந" : c) + (v ? v.slice(1) : "்");
      else if (v) out += v[0];
      else w = w.slice(1);
    }
    return out;
  });
}
// Conventional spellings for vowel lengths and sounds ambiguous in Latin script.
const personNames = {
  akash: "ஆகாஷ்", aakash: "ஆகாஷ்", jai: "ஜெய்", jay: "ஜெய்",
  kumar: "குமார்", mani: "மணி", kavya: "காவ்யா", raman: "ராமன்", arun: "அருண்",
  priya: "பிரியா", raj: "ராஜ்", raja: "ராஜா", ram: "ராம்",
  ravi: "ரவி", ramesh: "ரமேஷ்", suresh: "சுரேஷ்", ganesh: "கணேஷ்",
  vijay: "விஜய்", ajith: "அஜித்", karthik: "கார்த்திக்", kartik: "கார்த்திக்",
  rahul: "ராகுல்", divya: "திவ்யா", anitha: "அனிதா", anita: "அனிதா",
  deepa: "தீபா", bala: "பாலா", surya: "சூர்யா", hari: "ஹரி",
  krishna: "கிருஷ்ணா", lakshmi: "லட்சுமி", sri: "ஸ்ரீ", john: "ஜான்",
  david: "டேவிட்", michael: "மைக்கேல்", mary: "மேரி", alex: "அலெக்ஸ்",
};
const initials = "ஏ பி சி டி ஈ எஃப் ஜி எச் ஐ ஜே கே எல் எம் என் ஓ பி கியூ ஆர் எஸ் டி யூ வி டபிள்யூ எக்ஸ் ஒய் இசட்".split(" ");

export function tamilName(name) {
  return phonetic(name.replace(/\p{Script=Latin}\p{M}*/gu, letter =>
    letter.normalize("NFD").replace(/\p{M}/gu, "")), true);
}

const merchants = new Map();
export function tamilShop(name) {
  if (!merchants.has(name)) merchants.set(name, merchantTamil(name, phonetic));
  return merchants.get(name);
}
function atShop(name) {
  const label = tamilShop(name);
  if (label.endsWith("்")) return label.slice(0, -1) + "ில்";
  if (/[ிீை]$/.test(label)) return label + "யில்";
  return label + "-இல்";
}
export function configure(areas, directory) {
  for (const [name] of areas) names.set(name, tamil[name] || phonetic(name));
  for (const [id, , , info] of directory)
    if (info && cardSummaries[id])
      tamil[info.trim().replace(/\s+/g, " ")] = cardSummaries[id];
}
const periods = (h) =>
  h < 5
    ? "அதிகாலை"
    : h < 12
      ? "காலை"
      : h < 15
        ? "மதியம்"
        : h < 18
          ? "பிற்பகல்"
          : h < 20
            ? "மாலை"
            : "இரவு";
const meals = {
  Breakfast: "காலை உணவு",
  Lunch: "மதிய உணவு",
  Dinner: "இரவு உணவு",
  "Late-night tiffin": "பின்னிரவுச் சிற்றுண்டி",
};
const units = {
  cards: "அட்டைகள்",
  perks: "சலுகைகள்",
  saved: "சேமித்தவை",
  places: "இடங்கள்",
  files: "கோப்புகள்",
  minutes: "நிமிடங்கள்",
  "questions in memory": "கேள்விகள் நினைவகத்தில் உள்ளன",
  "visits left": "அனுமதிகள் மீதமுள்ளன",
};
const hours = {
  Mo: "திங்கள்",
  Mon: "திங்கள்",
  Tu: "செவ்வாய்",
  We: "புதன்",
  Th: "வியாழன்",
  Thu: "வியாழன்",
  Fr: "வெள்ளி",
  Fri: "வெள்ளி",
  Sa: "சனி",
  Su: "ஞாயிறு",
  PH: "அரசு விடுமுறை",
  am: "காலை",
  pm: "மாலை",
  AM: "காலை",
  to: "முதல்",
  opening: "திறக்கும்",
  hours: "நேரம்",
  open: "திறந்துள்ளது",
  Lunch: "மதிய உணவு",
};
const rules = [
  [
    /^Check eligibility · (.+)$/,
    (_, v) => t("Check eligibility") + " · " + t(v),
  ],

  [/^Good (?:morning|evening|afternoon)(.*)$/, (_, v) => "வணக்கம்" + v],
  [
    /^(\d+:\d+)\s*(am|pm)\s*·\s*(.+)\. (.+)$/,
    (_, time, ap, place, hint) =>
      periods((parseInt(time) % 12) + (ap === "pm" ? 12 : 0)) +
      " " +
      time +
      " · " +
      t(place) +
      ". " +
      t(hint),
  ],
  [
    /^(Breakfast|Lunch|Dinner|Late-night tiffin) at (.+)$/,
    (_, meal, name) => atShop(name) + " " + meals[meal],
  ],
  [
    /^([₹\d.,]+%?) off at (.+)$/,
    (_, rate, name) => atShop(name) + " " + rate + " தள்ளுபடி",
  ],
  [/^(\d+%) off$/, (_, v) => v + " தள்ளுபடி"],
  [
    /^([\d.]+) (km|m)( away, show me)?$/,
    (_, num, u, end) =>
      num +
      (u === "km" ? " கி.மீ" : " மீ") +
      (end === " away, show me" ? " தொலைவில், காட்டு" : ""),
  ],
  [/^(.+) ▾$/, (_, v) => t(v) + " ▾"],
  [
    /^(.+?)\. (Using |Distances are from )(.+)\.$/,
    (_, v, k, a) =>
      t(v + ".") + " " + t(a) + " பகுதியிலிருந்து தொலைவுகள் காட்டப்படுகின்றன.",
  ],
  [
    /^Distances are from (.+)\.$/,
    (_, a) => t(a) + " பகுதியிலிருந்து தொலைவுகள் காட்டப்படுகின்றன.",
  ],
  [/^accurate to about (\d+) m$/, (_, n) => "துல்லியம் சுமார் " + n + " மீ"],
  [
    /^within (\d+) km of (.+)$/,
    (_, n, a) => t(a) + " பகுதியில் " + n + " கி.மீ சுற்றளவில்",
  ],
  [
    /^([\d.]+ (?:km|m)) from (.+)$/,
    (_, d, a) => t(a) + " பகுதியிலிருந்து " + t(d),
  ],
  [/^Show (\d+) places$/, (_, n) => n + " இடங்களைக் காட்டு"],
  [
    /^Sample estimate before taxes. Minimum bill (.+)\.$/,
    (_, n) => "வரிக்கு முந்தைய மாதிரிக் கணக்கு. குறைந்தபட்ச பில் தொகை " + n + ".",
  ],
  [
    /^Confirm the exact variant, spending period, limits and excluded transactions with (.+)\.$/,
    (_, n) =>
      n +
      " அட்டையின் வகை, செலவுக் காலம், வரம்புகள், விலக்கப்பட்ட பரிவர்த்தனைகளை வழங்குநரிடம் உறுதிசெய்யவும்.",
  ],
  [/^Check (.+)$/, (_, n) => n + " விவரங்களைச் சரிபாருங்கள்"],
  [
    /^Food, Wi-Fi and a quiet seat before you fly\. (\d+).+$/,
    (_, n) =>
      "விமானப் பயணத்துக்கு முன் உணவு, இணைய வசதி, அமைதியான இருக்கை. இந்த உதாரணத்தில் இன்னும் " +
      n +
      " இலவச அனுமதிகள் உள்ளன.",
  ],
  [
    /^(\d+) perks on (\d+) cards\. (.+)$/,
    (_, n, c, v) =>
      c +
      " அட்டைகளில் " +
      n +
      " சலுகைகள். " +
      (v.startsWith("Sample")
        ? "மாதிரி சலுகைகள் குறிக்கப்பட்டுள்ளன."
        : "செலவிடும் முன் வழங்குநரின் விதிகளைப் பாருங்கள்."),
  ],
  [
    /^(\d+) cards, (\d+) perks\. (.+)$/,
    (_, n, c, v) =>
      n +
      " அட்டைகள், " +
      c +
      " சலுகைகள். " +
      (v.startsWith("Sample")
        ? "மாதிரிப் பணப்பை. தனிப்பயனாக்க உங்கள் அட்டைகளைத் தேர்ந்தெடுங்கள்."
        : "அட்டைப் பெயர்கள் மட்டும். எண்கள் சேமிக்கப்படாது."),
  ],
  [
    /^(\d+) (cards|places|perks|saved|files|minutes|questions in memory|visits left)$/,
    (_, n, k) => n + " " + units[k],
  ],
  [
    /^Search (\d+) cards or banks$/,
    (_, n) => n + " அட்டைகள் அல்லது வங்கிகளில் தேடு",
  ],
  [/^Remove (.+)\?$/, (_, n) => n + " அட்டையை நீக்கவா?"],
  [/^Digit (\d+)$/, (_, n) => "இலக்கம் " + n],
  [/^Step (\d+) of 4$/, (_, n) => "படி " + n + " / 4"],
  [/^Continue with (\d+) cards$/, (_, n) => n + " அட்டைகளுடன் தொடரவும்"],
  [/^You have (\d+) perks$/, (_, n) => "உங்களுக்கு " + n + " சலுகைகள் உள்ளன"],
  [/^Clears after (\d+) minutes$/, (_, n) => n + " நிமிடங்களில் அழிக்கப்படும்"],
  [
    /^Enter the 6-digit code sent to (.*)\.$/,
    (_, v) => v + " முகவரிக்கு அனுப்பிய 6 இலக்கக் குறியீட்டை உள்ளிடவும்.",
  ],
  [
    /^New code in (.+)$/,
    (_, v) => "புதிய குறியீடு " + v.replace(/s$/, " விநாடி") + " கழித்து",
  ],
  [/^Ask about (.+)$/, (_, v) => v + " பற்றிக் கேளுங்கள்"],
  [/^‹ (.+)$/, (_, v) => "‹ " + t(v)],
];
export function t(raw) {
  const key = raw.trim().replace(/\s+/g, " ");
  if (Object.hasOwn(tamil, key)) return tamil[key];
  if (names.has(key)) return names.get(key);
  if (!/[a-z]/i.test(key)) return raw;
  if (
    /\d/.test(key) &&
    /\b(?:Mo|Mon|Tu|We|Th|Fr|Sa|Su|PH|am|pm|AM|opening|Lunch)\b/.test(key) &&
    !key.includes(" · ")
  )
    return key.replace(/[a-z]+/gi, (w) => hours[w] || w);
  for (const [r, fn] of rules) {
    const m = key.match(r);
    if (m) return fn(...m);
  }
  for (const delim of [" · ", ", "])
    if (key.includes(delim)) return key.split(delim).map(t).join(delim);
  return raw;
}
function translateNode(node) {
  if (node.nodeType === 3) {
    const el = node.parentElement;
    if (
      !el ||
      el.closest(
        "script,style,textarea,.pc,[translate=no],.thread > [lang]:not(article),.thread .terms",
      )
    )
      return;
    if (el.tagName === "OPTION" && !el.hasAttribute("value"))
      el.value = el.textContent;
    const before = node.data,
      after = before.replace(/\S[\s\S]*\S|\S/, t);
    if (before !== after) node.data = after;
  } else if (node.nodeType === 1) {
    if (node.matches(".pc,[translate=no]")) return;
    for (const a of ["placeholder", "aria-label", "title", "alt"]) {
      const value = node.getAttribute(a);
      if (value && t(value) !== value) node.setAttribute(a, t(value));
    }
    for (const child of node.childNodes) translateNode(child);
  }
}
function localizeChanges(records) {
  for (const r of records) {
    if (r.type === "childList") {
      for (const n of r.addedNodes) if (n.isConnected) translateNode(n);
    } else if (r.target.isConnected) translateNode(r.target);
  }
}
let observer;
export function localize(app, enabled) {
  observer ??= new MutationObserver(localizeChanges);
  observer.disconnect();
  if (!enabled) return;
  translateNode(app);
  observer.observe(app, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["placeholder", "aria-label", "title", "alt"],
  });
}
