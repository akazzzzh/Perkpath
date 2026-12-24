import { estimate, ruleFor } from "./benefits.js";
const calculable = (id) => {
  const r = ruleFor(id);
  return r.rate || r.fixed || r.kind === "pair";
};
export function benefitReply(id, amount, money, say) {
  const result = estimate(id, Math.round(amount * 100));
  const { kind } = ruleFor(id);
  const net = money(result.due / 100),
    earned = money(result.value / 100);
  if (!result.qualified)
    return id === "dinner"
      ? say(
          "The sample discount needs a bill above ₹500. This bill wouldn’t qualify.",
          "மாதிரி சலுகைக்கு ₹500க்கு மேல் செலவிட வேண்டும். இந்தத் தொகைக்குத் தள்ளுபடி இல்லை.",
          "Sample offer-ku bill ₹500-ku mela irukkanum. Indha amount-ku discount illa.",
        )
      : say(
          "This amount falls outside the offer’s eligible range.",
          "இந்தத் தொகை சலுகைக்கான வரம்பில் இல்லை.",
          "Indha amount offer range-la illa.",
        );
  if (result.isPoints)
    return say(
      `With the sample 5% book offer, you’d earn ${result.value} points and pay ${net} now. Points are credited later.`,
      `மாதிரி 5% புத்தகச் சலுகையில் ${result.value} புள்ளிகள் கிடைக்கும். இப்போது ${net} செலுத்த வேண்டும். புள்ளிகள் பின்னர் சேரும்.`,
      `Sample 5% books offer-la ${result.value} points kidaikkum. Ippo ${net} pay pannanum. Points apram varum.`,
    );
  if (kind === "pair")
    return say(
      `For two equal-priced tickets, you’d save ${earned} and pay ${net} before fees. Otherwise the cheaper ticket is free.`,
      `இரு டிக்கெட்டுகளும் ஒரே விலை என்றால் ${earned} சேமித்து ${net} செலுத்தலாம். இல்லையெனில் குறைந்த விலை டிக்கெட் இலவசம். கட்டணங்கள் தனி.`,
      `Rendu ticket-um same price-na ${earned} save panni ${net} pay pannalaam. Illaati cheaper ticket free. Fees extra.`,
    );
  if (result.instant)
    return say(
      `If eligible, you’d save ${earned} and pay ${net} before taxes.`,
      `தகுதி இருந்தால் ${earned} சேமிக்கலாம். வரிக்கு முன் செலுத்த வேண்டியது ${net}.`,
      `Eligible-na ${earned} save pannalaam. Tax-ku munnaadi ${net} pay pannanum.`,
    );
  return say(
    `Pay ${net} now. The estimated benefit is up to ${earned}, subject to issuer limits. Check your statement for the credit.`,
    `இப்போது ${net} செலுத்துங்கள். வழங்குநரின் வரம்புகளுக்கு உட்பட்டு ${earned} வரை சலுகை கிடைக்கலாம். வரவைக் கணக்கு அறிக்கையில் பாருங்கள்.`,
    `Ippo ${net} pay pannunga. Bank limits poruthu ${earned} varaikkum benefit kidaikkalaam. Statement-la check pannunga.`,
  );
}
// A turn contains the question, the answer and enough context to handle a short reply.
const choices = {
  dining: ["Food near me", "அருகில் உணவகங்கள்", "Food offer irukka?"],
  books: ["Book discounts", "புத்தகச் சலுகைகள்", "Books-ku discount?"],
  movies: ["Movie tickets", "சினிமா டிக்கெட்", "Movie offers irukka?"],
  lounge: ["Lounge visits", "லவுஞ்ச் அனுமதி", "Lounge visits evlo?"],
  fuel: ["Fuel offers", "பெட்ரோல் சலுகைகள்", "Petrol-ku offer?"],
  forex: ["Forex charges", "நாணய மாற்றக் கட்டணம்", "Forex charges evlo?"],
  wallet: ["My cards", "என் அட்டைகள்", "En cards"],
  more: ["Show more places", "மேலும் இடங்கள்", "Innum kaatu"],
  area: ["Change area", "பகுதியை மாற்று", "Area maathalaam"],
  card: [
    "Which card should I use?",
    "எந்த அட்டை பயன்படுத்தலாம்?",
    "Endha card use pannalaam?",
  ],
  calc: ["Calculate my savings", "சேமிப்பைக் கணக்கிடு", "Evlo save pannalaam?"],
  browse: ["Other offers", "வேறு சலுகைகள்", "Vera offers"],
};
export const tamilChoice = (option) => choices[option.id]?.[1] || option.label;
const greetings =
  /^(?:hi+|hey+|he+l+o+|hai+|hiiya|hiya|yo|sup|good (?:morning|afternoon|evening)|vanak+am|வணக்கம்|ஹாய்|ஹலோ|காலை வணக்கம்)(?: (?:there|perkpath|bro|da|வணக்கம்))?$/i;
const locations =
  /\b(?:nearby|near me|places?|where|around me|restaurants?|shops?|stores?|pakkath\w*|enga)\b|அருகி|எங்கே|இடங்கள்/i;
const isMoney = /^(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d+)?\s*(?:rupees|rs|ரூபாய்)?$/i;
export function conversation({
  q,
  language,
  last,
  cat,
  target,
  benefits,
  cards,
  area,
  location,
  action,
  history,
  money,
}) {
  const code = { en: 0, ta: 1, tl: 2 }[language];
  const say = (...v) => v[code];
  const words = q
    .toLowerCase()
    .replace(/[^a-z0-9\u0b80-\u0bff]+/gu, " ")
    .trim();
  const topic = (id) => ({ label: choices[id][code], id });
  const menu = ["dining", "books", "lounge", "wallet"];
  const other = ["movies", "fuel", "forex", "books"];
  const lastTopic = last?.cat;
  const inherited = last?.bid && benefits.find((x) => x.id === last.bid);
  const direct = (text, ids = menu, extra = {}) => ({
    text,
    options: ids.map(topic),
    ...extra,
  });
  const match = (name) =>
    action === name ||
    choices[name].some((label) => label.toLowerCase() === q.toLowerCase());
  const context = {
    cat: lastTopic,
    bid: inherited?.id,
    location: last?.location,
  };
  // A social turn never opens a sales menu or repeats the previous benefit.
  const social = (text, intent = "social") => ({
    text,
    intent,
    options: [],
    social: true,
  });
  const repeated = (intent) => last?.intent === intent;
  const casual = words
    .replace(/^(?:he+y+|hi+|hello|vanakkam|வணக்கம்) +/, "")
    .replace(/ (?:bro|da|machan|dude|buddy|நண்பா)$/, "");
  if (
    /^(?:i m |i am |im |so |romba |naan |enakku )*(?:bored|bore adik+u(th[u]?)?|bore ah iruk+u|போர் அடிக்குது|போரடிக்குது)$/.test(
      casual,
    )
  )
    return social(
      say(
        "Want to try a riddle? What gets wetter the more it dries?",
        "ஒரு விடுகதை! துடைக்கத் துடைக்க இன்னும் நனைவது என்ன?",
        "Oru vidukathai! Thudaikka thudaikka innum nanaiyuradhu enna?",
      ),
      "riddle",
    );
  if (
    last?.intent === "riddle" &&
    !cat &&
    /^(?:a towel|towel|துண்டு|thundu|tell me|i don t know|idk|answer|theriyala|தெரியல|what)$/.test(
      words,
    )
  )
    return social(
      say(
        "A towel! It soaks up the water as it dries you.",
        "துண்டு! நம்மைத் துடைக்கும்போது அதுதான் நனையும்.",
        "Thundu! Namma thudaikka thudaikka adhu nanaiyum.",
      ),
    );
  if (greetings.test(words) || q.trim() === "👋") {
    if (repeated("hello"))
      return social(
        say("Hey again! I’m here.", "மீண்டும் வணக்கம்!", "Hey, inga dhaan irukken!"),
        "hello",
      );
    return social(
      say(
        "Hi! How’s your day going?",
        "வணக்கம்! இன்னைக்கு நாள் எப்படி போகுது?",
        "Vanakkam! Innaikku unga day epdi pogudhu?",
      ),
      "hello",
    );
  }
  if (
    /^(?:(?:no|nah|nope|nothing|not much|nothing much|nothing really|nothing special|nothing else|not now|no need|no thanks|no thank you|maybe later|never ?mind|leave it|forget it|that s all|that s it|just browsing|just looking|just chilling|just here|i m good thanks|not interested|i (?:don t|dont) (?:want|need) (?:anything|any help)|stop|summa|chumma|on+n?um illa\w*|edhuvum illa\w*|ven[ad]am|vendam|illa|சும்மா|ஒன்னும் இல்ல(?:ை)?|எதுவும் இல்லை|வேண்டாம்|இப்போ வேண்டாம்|போதும்)(?: (?:really|much|thanks|today|right now|just chilling|just browsing|special|ippo|dhaan|தான்))?)$/u.test(
      casual,
    ) ||
    /^(?:stop asking|don t ask|dont ask|stop suggesting|i m not shopping|i am not shopping)\b/.test(
      casual,
    )
  ) {
    if (
      repeated("pause") ||
      /^(stop|leave it|forget it|never ?mind|stop asking)/.test(casual)
    )
      return social(say("Got it.", "சரி.", "Seri."), "pause");
    return social(
      say(
        "No worries. I’m here if you feel like chatting.",
        "சரி, பரவாயில்லை. பேசணும்னா நான் இங்கே இருக்கேன்.",
        "Seri, parava illa. Pesa thonuchuna inga dhaan irukken.",
      ),
      "pause",
    );
  }
  if (
    /^(?:how (?:are|r) (?:you|u)(?: doing| today)?|how s it going|how s your day|how was your day|hru|what about you|and you|you|wbu|ep+p?a?di (?:iruk|pog)\w*|எப்படி இருக்கீங்க|எப்படி இருக்க|எப்படி இருக்கிறாய்|எப்படி இருக்கிறீர்கள்)$/.test(
      casual,
    )
  ) {
    const answered = ["hello", "well", "mood"].includes(last?.intent);
    return social(
      say(
        "I’m doing well, thanks for asking!",
        "நல்லா இருக்கேன், கேட்டதுக்கு நன்றி!",
        "Nalla irukken, ketadhukku thanks!",
      ) +
        (answered
          ? ""
          : say(
              " How about you?",
              " நீங்க எப்படி இருக்கீங்க?",
              " Neenga epdi irukkeenga?",
            )),
      "well",
    );
  }
  if (
    /^(?:(?:i m |i am |im |feeling |pretty |doing )?(?:good|well|fine|great|awesome|happy|not bad|alright|okay|ok|super|nalla irukken|நல்லா இருக்கேன்)(?: thanks)?|all good)$/.test(
      casual,
    )
  ) {
    const simple = /^ok(ay)?$/.test(casual) || last?.intent === "pause";
    return social(
      simple
        ? say("Okay!", "சரி!", "Seri!")
        : say(
            "Glad to hear it!",
            "கேட்கவே சந்தோஷமா இருக்கு!",
            "Super, ketkave sandhosham!",
          ),
      "mood",
    );
  }
  if (
    /^(?:thanks|thank you|ty|nandri|nanri|நன்றி|ரொம்ப நன்றி)(?: so much| a lot| for that)?$/.test(
      casual,
    )
  )
    return social(say("You’re welcome!", "மகிழ்ச்சி!", "Sandhosham!"), "thanks");
  if (
    /^(?:bye+|goodbye|see you|good night|போயிட்டு வரேன்|poitu varen)$/.test(
      casual,
    )
  )
    return social(say("Take care!", "போயிட்டு வாங்க!", "Paathukonga!"), "bye");
  if (
    /^(?:just (?:chatting|talking)|can we (?:just )?(?:chat|talk)|i (?:just )?want to (?:chat|talk)|pesalama|பேசலாமா)$/.test(
      casual,
    )
  )
    return social(
      say(
        "Sure. What’s on your mind?",
        "பேசலாமே. என்ன யோசிச்சிட்டு இருக்கீங்க?",
        "Pesalaame! Enna yosichittu irukkeenga?",
      ),
    );
  if (
    /^(?:i m |im |i am |feeling |really |so )*(?:sad|upset|tired|lonely|stressed|not good|not okay|bad|rough|a bad day|கஷ்டமா இருக்கு|சோர்வா இருக்கு|kashtama irukku)$/.test(
      casual,
    )
  )
    return social(
      say(
        "I’m sorry it’s been rough. Want to talk about what happened?",
        "கஷ்டமா இருக்குன்னு புரியுது. என்ன நடந்ததுன்னு பேச விருப்பமா?",
        "Kashtama irukku pola. Enna aachunu pesa viruppama?",
      ),
      "mood",
    );
  if (
    /^(?:who are you|what s your name|what is your name|are you (?:a )?(?:bot|human|real)|நீ யார்|nee yaaru)$/.test(
      casual,
    )
  )
    return social(
      say(
        "I’m Perkpath, an AI assistant. We can chat or look through your card benefits together.",
        "நான் பெர்க்பாத், ஒரு செயற்கை நுண்ணறிவு உதவியாளர். பேசலாம் அல்லது அட்டைச் சலுகைகளைப் பார்க்கலாம்.",
        "Naan Perkpath, oru AI assistant. Summa pesalaam, illa card offers paakalaam.",
      ),
    );
  if (
    /^(help|who are you|what can you do|what is perkpath|how does this work|உதவி|நீ யார்|enna panna mudiyum)$/.test(
      words,
    )
  )
    return direct(
      say(
        "I’m Perkpath. Ask about card benefits, nearby places, or a bill. Try “Dinner in Velachery” and then “What about ₹800?”",
        "நான் பெர்க்பாத். அட்டைச் சலுகைகள் அல்லது அருகிலுள்ள இடங்கள் பற்றி கேளுங்கள். உதாரணமாக, “வேளச்சேரியில் உணவகம் இருக்கா?”",
        "Naan Perkpath. Unga cards, offers, bill savings pathi kelunga. “Velachery-la dinner?” nu try pannunga.",
      ),
    );
  if (
    match("wallet") ||
    /^(?:show |list |what are |what s in )?(?:my |en )?(?:cards|wallet|அட்டைகள்)$/.test(
      words,
    )
  ) {
    const text = cards.length
      ? say(
          "Which card would you like to explore?",
          "எந்த அட்டையின் சலுகைகளைப் பார்க்கலாம்?",
          "Endha card pathi therinjukanum?",
        )
      : say(
          "Your wallet is empty. Add a card by name to check its benefits.",
          "உங்கள் அட்டையின் பெயரைச் சேர்த்தால் அதன் சலுகைகளைப் பார்க்கலாம்.",
          "Card peru add pannunga, offers paakalaam.",
        );
    return {
      text,
      options: cards
        .slice(0, 6)
        .map((c) => ({ label: c.name, id: "product:" + c.id })),
      link: "Wallet",
    };
  }
  if (target && !cat && !match("card")) {
    const categories = [...new Set(benefits.map((b) => b.cat))].filter(
      (k) => choices[k],
    );
    return direct(
      target.name +
        " · " +
        (benefits.length
          ? say(
              "Which benefit should we check?",
              "எந்தச் சலுகையைப் பார்க்கலாம்?",
              "Endha benefit paakalaam?",
            )
          : say(
              "No benefits are listed yet. Check with your issuer.",
              "சலுகை விவரங்களுக்கு உங்கள் வங்கியிடம் கேளுங்கள்.",
              "Offers pathi unga bank-kitta kelunga.",
            )),
      categories,
      { target: target.id, link: "CardDetail/" + target.id },
    );
  }
  if (
    match("area") ||
    /^(change (?:area|location)|வேறு பகுதி|area maathalaam)$/.test(words)
  ) {
    return {
      ...direct(
        say(
          "Which part of Chennai? Type a neighbourhood or pick one below.",
          "சென்னையில் எந்தப் பகுதி? பெயரை எழுதுங்கள் அல்லது கீழே தேர்ந்தெடுங்கள்.",
          "Chennai-la endha area? Peru type pannunga illa keezha choose pannunga.",
        ),
        [],
        context,
      ),
      intent: "area",
      options: ["Adyar", "Velachery", "T Nagar", "Anna Nagar"].map((label) => ({
        label,
        id: "location",
      })),
    };
  }
  if (
    match("browse") ||
    /^(offers?|discounts?|other offers|more offers|any offers|வேறு சலுகைகள்|vera offers)$/.test(
      words,
    )
  ) {
    return direct(
      say(
        "What would you like to save on?",
        "எதில் சலுகை தேடுகிறீர்கள்?",
        "Edhukku offer venum?",
      ),
      last?.options?.some((o) => o.id === "movies") ? menu : other,
    );
  }
  if (
    match("card") ||
    (/which card|best card|endha card|எந்த அட்டை/.test(words) && !cat)
  ) {
    if (!inherited)
      return direct(
        say(
          "What will you pay for? I’ll check your cards for that purchase.",
          "எதற்குப் பணம் செலுத்தப் போகிறீர்கள்?",
          "Edhukku pay panna poreenga?",
        ),
      );
    const name = cards.find((c) => c.id === inherited.card)?.name;
    return direct(
      say(
        (inherited.sample ? "In this example, try " : "Check ") +
          name +
          ". " +
          inherited.short +
          ". Confirm the terms before paying.",
        name +
          " அட்டையில் இந்தச் சலுகை உள்ளது. பணம் செலுத்தும் முன் விதிகளைச் சரிபாருங்கள்.",
        name +
          " card-la indha offer irukku. Pay panradhukku munnaadi terms check pannunga.",
      ),
      ["browse", "wallet"],
      context,
    );
  }
  const amount = Number(q.replace(/,/g, "").match(/\d+(?:\.\d+)?/)?.[0]);

  if (
    inherited &&
    calculable(inherited.id) &&
    (!cat || cat === lastTopic) &&
    (match("calc") ||
      /save|saving|how much|evlo|சேமி|எவ்வளவு/i.test(q) ||
      amount)
  ) {
    if (!amount)
      return direct(
        say(
          "What’s your eligible bill amount? Type a number, for example ₹800.",
          "உங்கள் கட்டணம் எவ்வளவு? உதாரணமாக ₹800 என்று எழுதுங்கள்.",
          "Bill evlo? ₹800 maadhiri oru amount type pannunga.",
        ),
        [],
        {
          ...context,
          intent: "amount",
          options: [400, 800, 1200].map((n) => ({
            id: "amount",
            label: "₹" + n,
          })),
        },
      );
    const reply = benefitReply(inherited.id, amount, money, say);
    return direct(reply, ["card", "calc", "browse"], context);
  }
  const more =
    match("more") ||
    /^(?:more|next|show more|others|more places|innum|மேலும்)$/.test(words);
  const placeRequest =
    (!!location &&
      (location.toLowerCase() === words ||
        !!lastTopic ||
        !!cat ||
        /offer|discount|near|around/.test(words))) ||
    (locations.test(q) && !/^where (are you|do you|is my)/.test(words)) ||
    more;
  const follow =
    placeRequest ||
    isMoney.test(q) ||
    /\b(?:it|that|this|there|them|also|else|same|how|why|when|what about|one|another|yes|adha|evlo|epdi)\b|அது|இது|எப்படி|எவ்வளவு/i.test(
      q,
    );
  const current = cat || (follow && lastTopic);
  if (!current && !target) {
    if (placeRequest || match("area"))
      return direct(
        say(
          "What are you looking for in ",
          "என்ன தேடுகிறீர்கள்? ",
          "Enna thedureenga? ",
        ) +
          (location || area) +
          "?",
        ["dining", "books", "movies", "fuel"],
        { location: location || area },
      );
    if (
      /\b(card|bank|fees?|interest|points|loan|cashback|payment|rewards?|benefits?|insurance|balance|savings?|discount|offer)\b|அட்டை|வங்கி|கட்டண|சலுகை/.test(
        words,
      )
    )
      return direct(
        say(
          "Which card or benefit do you mean?",
          "எந்த அட்டை அல்லது சலுகையைப் பற்றி கேட்கிறீர்கள்?",
          "Endha card illa offer pathi kekkureenga?",
        ),
        ["wallet", "browse"],
      );
    return {
      ...social(
        say(
          "I didn’t quite catch that. Could you say it another way?",
          "சரியாகப் புரியவில்லை. கொஞ்சம் வேற மாதிரி சொல்ல முடியுமா?",
          "Seriya puriyala. Konjam vera maadhiri solla mudiyuma?",
        ),
        "open",
      ),
      generate: true,
    };
  }
  return {
    cat: current,
    more,
    location: location || last?.location,
    placeRequest,
    options: [
      ...(calculable(inherited?.id) && current === lastTopic ? ["calc"] : []),
      "card",
      "browse",
    ].map(topic),
  };
}
export function nextChoices(entry) {
  const lang = { en: 0, ta: 1, tl: 2 }[entry.language];
  const ids = [];
  if (calculable(entry.bid)) ids.push("calc");
  if (entry.places.length) ids.push("more", "area");
  if (entry.bid) ids.push("card");
  ids.push("browse");
  return ids.map((id) => ({ id, label: choices[id][lang] }));
}

export function merchantConversation({key, language, name, benefit, card, places, reply, money}) {
  const code = {en:0,ta:1,tl:2}[language];
  const result = benefit ? estimate(benefit.id,80000) : null;
  const text = reply({language,merchant:name,card:card?.name,rate:benefit ? ruleFor(benefit.id).rate : null,
    saved:result ? money(result.value/100) : null,due:result ? money(result.due/100) : null,
    sample:benefit?.sample,lateNight:benefit?.id==='tiffin'});
  const options = [];
  if(benefit) options.push({id:'calc',label:['Calculate my bill','என் பில்லைக் கணக்கிடு','En bill calculate pannunga'][code]});
  options.push({id:'merchant_near',label:[`Nearest ${name}`,`அருகிலுள்ள ${name}`,`Nearest ${name}`][code]});
  options.push({id:'compare_cards',label:['Compare other cards','மற்ற அட்டைகளை ஒப்பிடு','Vera cards compare pannunga'][code]});
  return {key,language,text,options,merchant:name,bid:benefit?.id,cat:'dining',places,kind:language==='en'?'AskFood':'AskTamil'};
}

// One benefit explanation path for every category, with calculations from shared rules.
export function friendlyBenefit({benefit:b, cardName, language='en', money, translate=x=>x}) {
  const say=(en,ta,tl)=>language==='ta'?ta:language==='tl'?tl:en;
  const title=language==='ta'?translate(b.title):b.title;
  const terms=language==='ta'?translate(b.terms):b.terms;
  const r=ruleFor(b.id), result=estimate(b.id,80000);
  let example='';
  if (result.valid && result.value != null && result.qualified) {
    const saved=money(result.value/100),due=money(result.due/100);
    if(r.kind==='pair')example=say(`For example, two ₹400 tickets would save you ₹400, so you’d pay ₹400 before booking fees. If prices differ, the cheaper ticket is the free one.`,`உதாரணமாக, தலா ₹400 விலையுள்ள இரண்டு டிக்கெட்டுகளுக்கு ₹400 சேமிக்கலாம். முன்பதிவுக் கட்டணங்களுக்கு முன் ₹400 செலுத்துவீர்கள். விலைகள் வேறானால் குறைந்த விலை டிக்கெட் இலவசம்.`,`Example-ku rendu ₹400 tickets-na ₹400 save panni ₹400 pay pannalaam, booking fees separate. Price vera-na cheaper ticket free.`);
    else if(result.instant)example=say(`On an eligible ₹800 bill, you’d save ${saved} and pay ${due} before fees and taxes.`,`தகுதியான ₹800 பில்லில் ${saved} சேமித்து, கட்டணங்கள் மற்றும் வரிகளுக்கு முன் ${due} செலுத்தலாம்.`,`Eligible ₹800 bill-na ${saved} save panni ${due} pay pannalaam. Fees, tax separate.`);
    else if(result.isPoints && r.rate)example=say(`An eligible ₹800 purchase earns ${result.value} points. You still pay ₹800 now; the points’ cash value depends on redemption.`,`தகுதியான ₹800 செலவுக்கு ${result.value} புள்ளிகள் கிடைக்கும். இப்போது ₹800 செலுத்த வேண்டும். புள்ளிகளின் பண மதிப்பு பயன்படுத்தும் முறையைப் பொறுத்தது.`,`Eligible ₹800 purchase-ku ${result.value} points. Ippo full ₹800 pay pannanum; points value redemption poruthu maarum.`);
    else if(!result.isPoints)example=say(`An eligible ₹800 purchase could earn ${saved} back later. You pay ₹800 at checkout; the credit depends on the offer’s limits.`,`தகுதியான ₹800 செலவுக்கு ${saved} பின்னர் திரும்பக் கிடைக்கலாம். இப்போது முழு ₹800 செலுத்த வேண்டும். சலுகையின் வரம்புகள் பொருந்தும்.`,`Eligible ₹800 purchase-ku ${saved} later credit aagalaam. Checkout-la full ₹800 pay pannanum; offer limits apply aagum.`);
  }
  return [say(
    `${b.sample?'Your sample wallet has':'Here’s an option with your'} ${cardName} card — ${title.charAt(0).toLowerCase()+title.slice(1)}.`,
    `${b.sample?'உங்கள் மாதிரி அட்டைகளில்':'உங்கள் அட்டைகளில்'} ${cardName} மூலம் ${title} கிடைக்கலாம்.`,
    `${b.sample?'Unga sample wallet-la':'Unga wallet-la'} ${cardName} card use panna ${title} benefit irukku.`,
  ),example,say(`A couple of things to keep in mind when using it. ${terms}`,`பயன்படுத்தும்போது இதைக் கவனத்தில் கொள்ளுங்கள். ${terms}`,`Use pannumbodhu idha gavanichukonga. ${terms}`),say(
    `Would you like ${result.value!=null?'to work out savings for your amount, or ':''}help checking how to use it?`,
    `${result.value!=null?'உங்கள் தொகைக்கான சேமிப்பைக் கணக்கிடவா? அல்லது ':''}எப்படிப் பயன்படுத்துவது என்று பார்க்கலாமா?`,
    `${result.value!=null?'Unga amount-ku savings calculate pannava? Illa ':''}eppadi use pannalam-nu paakalaama?`,
  )].filter(Boolean).join('\n\n');
}
