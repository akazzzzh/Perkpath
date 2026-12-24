const steps = [
  [
    "Wallet",
    "Wallet",
    "பணப்பை",
    "Add Your Cards First",
    "முதலில் உங்கள் அட்டைகளைச் சேருங்கள்",
    "Choose your credit and debit cards by name in Wallet. Perkpath uses them to match offers to your cards. You won’t need your full card number.",
    "பணப்பையில் உங்கள் கடன் மற்றும் பற்று அட்டைகளைப் பெயர் மூலம் தேர்ந்தெடுங்கள். அவற்றுக்குப் பொருந்தும் சலுகைகளை Perkpath காட்டும். முழு அட்டை எண் தேவையில்லை.",
  ],
  [
    "Ask",
    "Ask",
    "கேளுங்கள்",
    "Ask in English, Tamil, or Tanglish",
    "ஆங்கிலம், தமிழ் அல்லது தங்கிலீஷில் கேளுங்கள்",
    "Try “Where should I eat under ₹400?” or “Lounge visit எத்தனை இருக்கு?” Get suggestions based on the cards in your wallet.",
    "“₹400-க்குள் எங்கே சாப்பிடலாம்?” அல்லது “எத்தனை லவுஞ்ச் அனுமதிகள் உள்ளன?” என்று கேளுங்கள். உங்கள் அட்டைகளுக்கேற்ப பதில் கிடைக்கும்.",
  ],
  [
    "Nearby",
    "Nearby",
    "அருகில்",
    "Explore Offers Around You",
    "அருகிலுள்ள சலுகைகளைக் கண்டறியுங்கள்",
    "Choose an area or tap Use GPS in Nearby. Find restaurants, cafés and shops, then check which card benefits may apply before you go.",
    "அருகில் பக்கத்தில் ஒரு பகுதியைத் தேர்ந்தெடுங்கள் அல்லது உங்கள் இருப்பிடத்தைப் பயன்படுத்துங்கள். உணவகங்கள், காபிக் கடைகள் மற்றும் அங்காடிகளில் கிடைக்கும் அட்டைச் சலுகைகளைப் பாருங்கள்.",
  ],
  [
    "Offer",
    "How to use it",
    "பயன்படுத்துவது எப்படி",
    "Calculate Savings & Claim Easily",
    "சேமிப்பைக் கணக்கிட்டுச் சலுகையைப் பெறுங்கள்",
    "Open an offer and enter your bill to estimate what you’ll pay. Follow the three steps and expand Card details & exclusions to check the terms.",
    "சலுகையைத் திறந்து பில் தொகையை உள்ளிட்டால் செலுத்த வேண்டிய தொகையை அறியலாம். மூன்று படிகளையும் பின்பற்றி, அட்டை விவரங்களும் விலக்குகளும் பகுதியில் விதிகளைப் பாருங்கள்.",
  ],
  [
    "Activity",
    "Activity",
    "செயல்பாடுகள்",
    "Track Your Total Savings",
    "மொத்த சேமிப்பைக் கண்காணியுங்கள்",
    "After you pay, tap Mark Offer as Used. Activity records the offer, card and savings. Reward points stay separate from cash savings.",
    "பணம் செலுத்தியதும் பயன்படுத்தியதாகப் பதிவு செய்யுங்கள். செயல்பாடுகளில் சலுகை, அட்டை மற்றும் சேமிப்பு பதிவாகும். வெகுமதிப் புள்ளிகள் தனியாகக் காட்டப்படும்.",
  ],
  [
    "Perks",
    "Perks",
    "சலுகைகள்",
    "Compare Your Card Benefits",
    "அட்டைச் சலுகைகளை ஒப்பிடுங்கள்",
    "Browse benefits by category in Perks. Open a benefit to read its terms or compare cards before deciding which one to use.",
    "சலுகைகள் பக்கத்தில் வகை வாரியாகப் பலன்களைப் பாருங்கள். எந்த அட்டையைப் பயன்படுத்துவது என முடிவு செய்யும் முன் விதிகளைப் படித்து அட்டைகளை ஒப்பிடுங்கள்.",
  ],
  [
    "Saved",
    "Saved",
    "சேமித்தவை",
    "Keep Your Favourites Handy",
    "பிடித்தவற்றைச் சேமியுங்கள்",
    "Tap Save on an offer, benefit or chat answer. Find it again in Saved whenever you’re ready to use it.",
    "சலுகை, அட்டைப் பலன் அல்லது பதிலில் சேமி என்பதைத் தட்டுங்கள். பிறகு சேமித்தவை பக்கத்தில் எப்போது வேண்டுமானாலும் பார்க்கலாம்.",
  ],
];

export function showTour(app, ta, index, update) {
  const dialog = document.createElement("dialog");
  dialog.className = "appTour";
  dialog.setAttribute("translate", "no");
  dialog.setAttribute("aria-labelledby", "tourTitle");
  dialog.setAttribute("aria-describedby", "tourText");
  dialog.innerHTML = `<div class="tourFocus" aria-hidden="true"></div>
 <section class="tourCard">
 <div class="tourTrack" aria-hidden="true">${steps.map(() => "<i></i>").join("")}</div>
 <div aria-live="polite" aria-atomic="true">
 <header class="row"><span class="tourIcon" aria-hidden="true"></span><b class="g"></b><span class="tourCount"></span></header>
 <h2 id="tourTitle"></h2><p id="tourText"></p>
 </div>
 <footer class="row"><button class="tourSkip">${ta ? "தவிர்" : "Skip tour"}</button>
 <button class="tourBack b i" aria-label="${ta ? "பின்செல்" : "Back"}" title="${ta ? "பின்செல்" : "Back"}"><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>
 <button autofocus class="tourNext b p"></button></footer></section>`;
  const el = (q) => dialog.querySelector(q);
  const focus = el(".tourFocus"),
    card = el(".tourCard"),
    next = el(".tourNext"),
    back = el(".tourBack");
  const initialY = window.scrollY;
  let target;
  function position() {
    if (!dialog.open || !target) return;
    const r = target.getBoundingClientRect(),
      w = dialog.clientWidth,
      h = dialog.clientHeight;
    const gap = 18,
      margin = 14;
    const left = Math.max(3, r.left - 4),
      top = Math.max(3, r.top - 4),
      right = Math.min(w - 3, r.right + 4),
      bottom = Math.min(h - 3, r.bottom + 4);
    Object.assign(focus.style, {
      left: left + "px",
      top: top + "px",
      width: right - left + "px",
      height: bottom - top + "px",
    });
    const cw = card.offsetWidth;
    const beside = w - right >= cw + gap + margin;
    const above = top > h - bottom;
    const available = beside
      ? h - 2 * margin
      : (above ? top : h - bottom) - gap - margin;
    card.style.maxHeight = Math.max(120, available) + "px";
    const x = beside
      ? right + gap
      : Math.max(margin, Math.min(w - cw - margin, (left + right - cw) / 2));
    const y = beside
      ? Math.max(
          margin,
          Math.min(
            h - card.offsetHeight - margin,
            (top + bottom - card.offsetHeight) / 2,
          ),
        )
      : above
        ? top - gap - card.offsetHeight
        : bottom + gap;
    Object.assign(card.style, {
      left: x + "px",
      top: Math.max(margin, y) + "px",
    });
  }
  function draw() {
    const [key, en, local, title, taTitle, copy, taCopy] = steps[index];
    const phone = !app.querySelector(".side")?.offsetWidth;
    const viaMore = phone && ["Wallet", "Activity", "Saved"].includes(key);
    const nav = (name) =>
      app.querySelector(`${phone ? ".tabs" : ".side"} a[href="#${name}"]`);
    const offer = app.querySelector(
      '.hero a[href^="#Offer/"],.hero a[href^="#PerkDetail/"]',
    );
    target =
      key === "Offer" ? offer || nav("Nearby") : nav(viaMore ? "Menu" : key);
    target ||= app.querySelector("h1");
    const icon = app.querySelector(
      `.side a[href="#${key === "Offer" ? "Perks" : key}"] svg`,
    );
    el(".tourIcon").replaceChildren(...(icon ? [icon.cloneNode(true)] : []));
    el("header b").textContent =
      (viaMore ? (ta ? "மேலும் › " : "More › ") : "") + (ta ? local : en);
    el(".tourCount").textContent = ta
      ? `படி ${index + 1} / ${steps.length}`
      : `Step ${index + 1} of ${steps.length}`;
    el("#tourTitle").textContent = ta ? taTitle : title;
    el("#tourText").textContent =
      (key === "Offer" && !offer
        ? ta
          ? "அருகில் பக்கத்திற்குச் செல்லுங்கள். "
          : "Start in Nearby. "
        : "") + (ta ? taCopy : copy);
    dialog
      .querySelectorAll(".tourTrack i")
      .forEach((dot, i) => dot.classList.toggle("filled", i <= index));
    back.disabled = index === 0;
    next.textContent =
      index === steps.length - 1
        ? ta
          ? "முடி"
          : "Finish"
        : ta
          ? "அடுத்து"
          : "Next";
    card.scrollTop = 0;
    if (target.closest(".hero,.side"))
      target.scrollIntoView({ block: "nearest", behavior: "instant" });
    if (target.closest(".hero"))
      target.scrollIntoView({ block: "center", behavior: "instant" });
    position();
    if (back.disabled || !dialog.contains(document.activeElement))
      next.focus({ preventScroll: true });
  }
  function cleanup() {
    window.removeEventListener("resize", position);
    window.removeEventListener("scroll", position, true);
    observer.disconnect();
    dialog.close();
    dialog.remove();
  }
  function finish() {
    cleanup();
    update(null);
    window.scrollTo({ top: initialY, behavior: "instant" });
    app
      .querySelector(".side [aria-current=page],.tabs [aria-current=page]")
      ?.focus({ preventScroll: true });
  }
  function move(delta) {
    if (index + delta === steps.length) return finish();
    if (index + delta < 0) return;
    index += delta;
    update(index);
    draw();
  }
  next.onclick = () => move(1);
  back.onclick = () => move(-1);
  el(".tourSkip").onclick = finish;
  dialog.oncancel = (e) => {
    e.preventDefault();
    finish();
  };
  dialog.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      move(e.key === "ArrowLeft" ? -1 : 1);
    }
  };
  app.append(dialog);
  dialog.showModal();
  const observer = new ResizeObserver(position);
  observer.observe(card);
  window.addEventListener("resize", position);
  window.addEventListener("scroll", position, true);
  draw();
  return cleanup;
}
