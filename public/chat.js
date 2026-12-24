// Tamil script takes priority even in questions containing English brand names.
export function detectLanguage(q) {
  if (/[\u0b80-\u0bff]/u.test(q)) return "ta";
  if (
    /\b(?:irka|summa|adikkuthu|adikuthu|thundu|theriyala|chumma|pesalama|nalla|irukken|onnum|onnume|edhuvum|venam|vendam|pesa|kashtama|vanakkam|vanakam|nandri|nanri|epdi|eppdi|edhuku|epadi|ethuku|enga|ethanai|evlo|evvalavu|ennaik[u]?|kadaik\w*|kudunga|poga|pogalaama|sapdu\w*|saaptu|aagudha|aagatha|payanpaduth\w*|illaya|iruka|enakku|intha|antha|andha|idhu|ithu|enna\w*|enakku|enaku|enoda|ennoda|enga\w*|ep+adi\w*|ep+o\w*|e[vw]+a?lo\w*|ethana\w*|eththa\w*|edhu|ethu|yaaru|naa[n]?|naan|namma|indha|iruk\w*|ir[u]?kk\w*|irundha\w*|ila+ya|illai|illa|k[eia]d[aie]+[ckg]\w*|kida\w*|varuma\w*|mudiy\w*|venum|vendum|venuma|pann\w*|panr\w*|aagum\w*|aaguma|aachu|soll\w*|kaatu\w*|paaru\w*|vaang\w*|vang\w*|saap\w*|sapad\w*|puth?a?th?agam\w*|pusth?akam\w*|padam|marundhu|maligai|thallubadi|salugai|kitta|pakkath\w*|edhavadhu|ethavathu|dhaan|thaana|ku|kku|oda|la|le|ah|aa|dha|keda\w*)\b/i.test(
      q,
    ) ||
    /\b(?:books?|cards?|food|petrol|offers?|discount|cashback|lounge|movies?|ticket|bill|fuel|shop|hotel)(?:ku|kku|la|ula|oda|um|aa)\b/i.test(
      q,
    )
  )
    return "tl";
  return "en";
}

const mixedPrompts = [
  "Can I get a discount on books?",
  "புத்தகங்களுக்கு தள்ளுபடி கிடைக்குமா?",
  "Books-ku discount kidaikuma?",
];
let cycle, fade, idle;
export function animateComposer(input, reduced, tamil = false) {
  const prompts = tamil
    ? [
        "புத்தகங்களுக்குத் தள்ளுபடி கிடைக்குமா?",
        "அருகில் எங்கே சாப்பிடலாம்?",
        "சினிமா டிக்கெட் சலுகைகள் உள்ளதா?",
      ]
    : mixedPrompts;
  clearInterval(cycle);
  clearTimeout(fade);
  clearTimeout(idle);
  if (!input) return;
  let i = 0;
  const box = input.closest(".composer");
  const quiet = () =>
    reduced || matchMedia("(prefers-reduced-motion: reduce)").matches;
  input.placeholder = prompts[i];
  input.addEventListener("input", () => {
    clearTimeout(idle);
    clearTimeout(fade);
    input.classList.remove("fading");
    box.classList.toggle("typing", !!input.value && !quiet());
    idle = setTimeout(() => box.classList.remove("typing"), 700);
  });
  cycle = setInterval(() => {
    if (input.value || document.hidden) return;
    const change = () => {
      input.placeholder = prompts[++i % prompts.length];
      input.classList.remove("fading");
    };
    if (quiet()) change();
    else {
      input.classList.add("fading");
      fade = setTimeout(change, 260);
    }
  }, 4200);
}

const benefits = {
  bpcl13: [
    "பாரத் பெட்ரோலியம் நிலையங்களில் தகுதியான எரிபொருள் செலவுக்கு 13 மடங்கு புள்ளிகள் கிடைக்கலாம். இது விலைத் தள்ளுபடி அல்ல.",
    "BPCL pump-la eligible fuel spends-ku 13X points kidaikkalaam. Idhu direct discount illa.",
  ],
  click10: [
    "தேர்ந்தெடுக்கப்பட்ட இணையதளங்களில் வாங்கினால் 10 மடங்கு புள்ளிகள் கிடைக்கலாம். பங்கேற்கும் தளங்களின் பட்டியலைச் சரிபாருங்கள்.",
    "Select online partners-kitta vaangina 10X points kidaikkalaam. Partner list-a check pannunga.",
  ],
  cash5: [
    "தகுதியான இணையவழி வாங்குதல்களுக்கு 5% வரை பணம் திரும்பக் கிடைக்கலாம். மாத வரம்பைச் சரிபாருங்கள்.",
    "Eligible online spends-ku 5% varaikkum cashback kidaikkalaam. Monthly cap-a check pannunga.",
  ],
  pay: [
    "கூகுள் பே வழியாகச் செலுத்தும் தகுதியான கட்டணங்களுக்கு 5% பணம் திரும்பக் கிடைக்கலாம்.",
    "Google Pay-la eligible utility bills pay pannina 5% cashback kidaikkalaam.",
  ],
  ola: [
    "ஸ்விக்கி, சொமாட்டோ, ஓலா செயலிகளில் தகுதியான செலவுக்கு 4% பணம் திரும்பக் கிடைக்கலாம். கடையில் நேரடியாகச் செலுத்தினால் பொருந்தாது.",
    "Swiggy, Zomato, Ola app-la pay pannina 4% cashback kidaikkalaam. Nerla pay pannina indha rate illa.",
  ],
  aceair: [
    "ஆண்டுக்கு நான்கு முறை வரை உள்நாட்டு விமான நிலைய ஓய்வறையைப் பயன்படுத்தலாம். குறைந்தபட்சச் செலவைச் சரிபாருங்கள்.",
    "Oru varushathula 4 domestic lounge visits varaikkum kidaikkalaam. Minimum spend-a check pannunga.",
  ],
  wealthair: [
    "ஆண்டுக்கு நான்கு உள்நாட்டு மற்றும் நான்கு பன்னாட்டு ஓய்வறை அனுமதிகள் வரை கிடைக்கலாம். காலாண்டு வரம்பைச் சரிபாருங்கள்.",
    "Varushathukku 4 domestic, 4 international lounge visits varaikkum kidaikkalaam. Quarterly limit-a check pannunga.",
  ],
  neofood: [
    "சொமாட்டோவில் தகுதியான ₹499 அல்லது அதற்கு மேற்பட்ட ஆர்டர்களுக்கு ₹120 வரை தள்ளுபடி. மாதம் இருமுறை பயன்படுத்தலாம்.",
    "Zomato-la ₹499 illa adhukku mela eligible order-na AXISNEO code use pannunga. ₹120 varaikkum discount, maasathukku rendu murai.",
  ],
  amazon: [
    "அமேசான் பிரைம் உறுப்பினர்களுக்குத் தகுதியான பொருட்களில் 5% வரை அமேசான் பே இருப்பாகக் கிடைக்கலாம்.",
    "Prime member-na eligible Amazon purchases-ku 5% varaikkum Amazon Pay balance kidaikkalaam.",
  ],
  flip: [
    "ஃபிளிப்கார்ட் மற்றும் கிளியர்டிரிப்பில் தகுதியான செலவுகளுக்கு 5% பணம் திரும்பக் கிடைக்கலாம்.",
    "Flipkart, Cleartrip-la eligible spends-ku 5% cashback kidaikkalaam.",
  ],
  myntra: [
    "மின்த்ராவில் தகுதியான செலவுகளுக்கு 7.5% பணம் திரும்பக் கிடைக்கலாம்.",
    "Myntra-la eligible purchases-ku 7.5% cashback kidaikkalaam.",
  ],
  ix: [
    "இக்சிகோவில் தகுதியான பேருந்து முன்பதிவுகளுக்கு 10% தள்ளுபடி. அதிகபட்சம் ₹300.",
    "Ixigo-la eligible bus booking-ku IXIGOCCBUS code use pannunga. 10% discount, maximum ₹300.",
  ],
  mr: [
    "ஒரே மாதத்தில் தலா ₹1,500 அல்லது அதற்கு மேல் நான்கு முறை தகுதியான செலவு செய்தால் 1,000 கூடுதல் புள்ளிகள் கிடைக்கலாம்.",
    "Orey maasathula ₹1,500 illa adhukku mela 4 eligible transactions pannina 1,000 bonus points kidaikkalaam.",
  ],
  mr2: [
    "முதலில் பதிவு செய்து, ஒரே மாதத்தில் ₹20,000 தகுதியான செலவு செய்தால் 1,000 கூடுதல் புள்ளிகள் கிடைக்கலாம்.",
    "Mudhalla enrol pannitu oru maasathula ₹20,000 eligible spend pannina 1,000 bonus points kidaikkalaam.",
  ],
  save10: [
    "தேர்ந்தெடுக்கப்பட்ட அன்றாடச் செலவுகளுக்கு 10 மடங்கு புள்ளிகள் கிடைக்கலாம். தகுதியான பிரிவுகளையும் வரம்பையும் சரிபாருங்கள்.",
    "Select daily spends-ku 10X points kidaikkalaam. Eligible categories-um cap-um check pannunga.",
  ],

  books: [
    "புத்தகங்கள் வாங்கினால் 5% வெகுமதிப் புள்ளிகள் கிடைக்கலாம். இது உடனடித் தள்ளுபடி அல்ல. கடையில் இந்தச் சலுகை உள்ளதா என்று முன்பே கேளுங்கள்.",
    "Books vaangina 5% reward points kidaikkalaam. Bill-la direct discount illa. Andha kadaiyila offer irukka-nu mudhalla kettukkonga.",
  ],
  dinner: [
    "ஜைத்தூனில் அமர்ந்து சாப்பிடும்போது கட்டணம் ₹500க்கு மேல் இருந்தால் 15% தள்ளுபடி. வீட்டுக்கு அனுப்பும் ஆர்டர்களுக்குப் பொருந்தாது.",
    "Zaitoon-la dine-in bill ₹500-ku mela irundha 15% discount. Delivery-ku indha offer illa.",
  ],
  tiffin: [
    "ஏ டூ பியில் இரவு 9 மணிக்குப் பிறகு அமர்ந்து சாப்பிட்டால் 10% தள்ளுபடி கிடைக்கலாம்.",
    "A2B-la night 9 manikku appuram dine-in pannina 10% discount kidaikkalaam.",
  ],
  movies: [
    "இரண்டு திரையரங்க நுழைவுச்சீட்டுகள் வாங்கினால் குறைந்த விலையுள்ள சீட்டு இலவசம். முன்பதிவுக் கட்டணம் தனி.",
    "Rendu movie tickets vaangina, kammi vilai ticket free. Booking fee thani.",
  ],
  health: [
    "பங்கேற்கும் மருந்தகங்களில் சில மருந்துகளுக்கு 10% தள்ளுபடி கிடைக்கலாம்.",
    "Sila marundhukku 10% discount kidaikkalaam. Pharmacy-la confirm pannunga.",
  ],
  rewards: [
    "தகுதியுள்ள மளிகைப் பொருட்கள் வாங்கினால் கூடுதல் புள்ளிகள் கிடைக்கலாம்.",
    "Eligible grocery purchases-ku extra points kidaikkalaam.",
  ],
  fuel: [
    "எரிபொருள் கூடுதல் கட்டணத்தில் விலக்கு கிடைக்கலாம். தகுதியான தொகையையும் மாத வரம்பையும் சரிபாருங்கள்.",
    "Petrol surcharge waiver irukkalaam. Bill amount-um monthly limit-um check pannunga.",
  ],
  forex: [
    "தகுதியான வெளிநாட்டுப் பரிவர்த்தனைகளுக்கு வங்கியின் கூடுதல் நாணய மாற்றக் கட்டணம் இல்லை. அந்த நாட்டின் நாணயத்தில் செலுத்துங்கள். மற்ற கட்டணங்கள் இருக்கலாம்.",
    "Eligible international spends-ku forex markup illa. Local currency-la pay pannunga. Vera charges irukkalaam.",
  ],
  travel: [
    "பயணத்தில் தீவிர உடல்நலப் பிரச்சினை ஏற்பட்டால் மருத்துவப் போக்குவரத்துக்கு உதவி கிடைக்கலாம். முதலில் காப்பீட்டு நிறுவனத்தை அழையுங்கள்.",
    "Travel pannumbodhu serious medical emergency-na transport cover irukkalaam. Mudhalla insurer-a call pannunga.",
  ],
  wpoints: [
    "தகுதியான பரிவர்த்தனைகளுக்கு நான்கு மடங்கு வரை புள்ளிகள் கிடைக்கலாம்.",
    "Eligible spends-ku 4X varaikkum points kidaikkalaam.",
  ],
  live: [
    "உணவகம், உணவு விநியோகம் மற்றும் மளிகைச் செலவுகளுக்கு 10% பணம் திரும்பக் கிடைக்கலாம். மொத்த மாத வரம்பு ₹1,200.",
    "Dining, delivery, groceries-ku 10% cashback kidaikkalaam. Moonukkum serthu monthly limit ₹1,200.",
  ],
  market: [
    "தகுதியான மளிகைச் செலவுகளுக்கு 10% பணம் திரும்பக் கிடைக்கலாம். மற்ற பிரிவுகளுடன் சேர்த்து மாத வரம்பு ₹1,200.",
    "Groceries-ku 10% cashback kidaikkalaam. Matha categories-oda serthu monthly cap ₹1,200.",
  ],
  id: [
    "மாணவர் அடையாள அட்டை செல்லுபடியாகிறதா என்றும் கடை இந்தத் திட்டத்தில் உள்ளதா என்றும் சரிபாருங்கள்.",
    "ISIC card valid-aa irukka, kadai partner list-la irukka-nu check pannunga.",
  ],
};
benefits.wfx = benefits.ixfx = benefits.forex;
benefits.sbifuel = benefits.petrol = benefits.ixfuel = benefits.fuel;

export function localReply(language, b, privateData, remaining, hasPlaces) {
  const ta = language === "ta";
  if (privateData)
    return ta
      ? "தனிப்பட்ட விவரங்களை நீக்கிவிட்டேன். அட்டையின் பெயரை மட்டும் குறிப்பிட்டு மீண்டும் கேளுங்கள்."
      : "Personal details-a remove pannitten. Card peru mattum solli thirumba kelunga.";
  if (!b)
    return (
      (hasPlaces
        ? ta
          ? "அருகிலுள்ள சில இடங்களைக் கீழே பார்க்கலாம். "
          : "Pakkathula irukkura places-a keezha paarunga. "
        : "") +
      (ta
        ? "சேர்ந்து பார்க்கலாம்! உங்கள் தற்போதைய அட்டைகளில் இதற்கான சலுகை இன்னும் உறுதியாகக் கிடைக்கவில்லை. எந்தக் கடை அல்லது அட்டையைப் பற்றித் தெரிந்துகொள்ள விரும்புகிறீர்கள்?"
        : "Serndhu paakalaam! Unga current cards-la indha offer innum confirm aagala. Endha shop illa card pathi therinjukanum?")
    );
  if (b.id === "lounge")
    return ta
      ? "மாதிரி அட்டையில் இன்னும் " +
          remaining +
          " லவுஞ்ச் அனுமதிகள் உள்ளன. உண்மையான எண்ணிக்கையை வங்கியிடம் உறுதி செய்யுங்கள்."
      : "Sample card-la innum " +
          remaining +
          " lounge visits irukku. Bank-kitta confirm pannunga.";
  const prefix = b.sample ? (ta ? "மாதிரி சலுகை · " : "Sample offer · ") : "";
  const answer = benefits[b.id]?.[ta ? 0 : 1];
  if (answer) return prefix + answer;
  const rate = b.short.match(/\d+(?:\.\d+)?%/)?.[0];
  return (
    prefix +
    (rate
      ? ta
        ? "சலுகை விவரங்களில் " + rate + " குறிப்பிடப்பட்டுள்ளது. "
        : "Offer details-la " + rate + " mention pannirukku. "
      : "") +
    (ta
      ? "உங்கள் அட்டையில் தொடர்புடைய சலுகை உள்ளது. கீழே உள்ள விதிகளில் குறைந்தபட்சச் செலவு, வரம்பு, விலக்குகள் ஆகியவற்றைச் சரிபாருங்கள்."
      : "Unga card-la related benefit irukku. Minimum spend, limit, exclusions ellam keezha irukkura terms-la check pannunga.")
  );
}

// Friendly merchant wording uses verified wallet matches and the shared calculator.
export function merchantReply({language, merchant, card, rate, saved, due, sample, lateNight, terms}) {
  const say = (en,ta,tl) => language === 'ta' ? ta : language === 'tl' ? tl : en;
  if (!card) return say(
    `Let’s check ${merchant}! I don’t have a confirmed offer for this restaurant on the cards in your wallet yet. I can show you its branches, or you can add another card and we’ll check again.`,
    `${merchant}-இல் என்ன சலுகை இருக்கிறது என்று பார்க்கலாம்! உங்கள் அட்டைகளில் இந்த உணவகத்திற்கான சலுகை இன்னும் உறுதியாகக் கிடைக்கவில்லை. அருகிலுள்ள கிளைகளைக் காட்டவா? வேறு அட்டை இருந்தால் அதையும் சேர்த்துப் பார்க்கலாம்.`,
    `${merchant}-la enna offer irukku-nu paakalaam! Unga wallet cards-la indha restaurant-ku confirmed offer innum kidaikkala. Pakkathula irukkura branch kaatava? Vera card irundha add panni check pannalaam.`,
  );
  const intro = say(
    `${sample ? 'In your sample wallet, you can try' : 'Yes! Your wallet lists'} ${rate}% off at ${merchant} with ${card}.`,
    `${sample ? 'உங்கள் மாதிரி அட்டைகளில்' : 'உங்கள் அட்டைகளில்'} நல்ல சலுகை இருக்கிறது! ${card} அட்டையைப் பயன்படுத்தி ${merchant}-இல் ${rate}% தள்ளுபடி பெறலாம்.`,
    `${sample ? 'Unga sample wallet-la' : 'Unga wallet-la'} nalla deal irukku! ${card} card use panna ${merchant}-la ${rate}% off kidaikkum.`,
  );
  const example = say(
    `For an eligible ₹800 bill, that’s ${saved} saved, so you’d pay ${due} before taxes.`,
    `தகுதியான ₹800 பில்லுக்கு ${saved} சேமிக்கலாம். வரிகளுக்கு முன் ${due} செலுத்தினால் போதும்.`,
    `Eligible ₹800 bill-na ${saved} save pannalaam. Tax-ku munnaadi ${due} pay panna pothum.`,
  );
  const caveat = lateNight ? say(
    'Just plan for dine-in after 9 PM at a participating branch. Check with the branch before ordering.',
    'இந்தச் சலுகை இரவு 9 மணிக்குப் பிறகு உணவகத்தில் அமர்ந்து சாப்பிடுவதற்குத்தான். ஆர்டர் செய்வதற்கு முன் கிளையில் உறுதி செய்துகொள்ளுங்கள்.',
    'Idhu night 9 PM-ku apram dine-in-ku dhaan. Order panradhukku munnaadi branch-la confirm pannunga.',
  ) : say(
    'Just keep the dine-in bill above ₹500. Delivery and taxes aren’t included in the discount, so check with the branch before ordering.',
    'உணவகத்தில் அமர்ந்து சாப்பிடும்போது பில் ₹500-க்கு மேல் இருக்க வேண்டும். டெலிவரி மற்றும் வரிகளுக்குத் தள்ளுபடி கிடையாது. ஆர்டர் செய்வதற்கு முன் கிளையில் உறுதி செய்துகொள்ளுங்கள்.',
    'Dine-in bill ₹500-ku mela irundha pothum. Delivery, tax-ku discount illa. Order panradhukku munnaadi branch-la confirm pannunga.',
  );
  return [intro,example,caveat,say(
    `Shall I calculate your bill, or show you the nearest ${merchant}?`,
    `உங்கள் பில்லுக்கான சேமிப்பைக் கணக்கிடவா? அல்லது அருகிலுள்ள ${merchant} கிளையைக் காட்டவா?`,
    `Unga bill-ku savings calculate pannava? Illa nearest ${merchant} branch kaatava?`,
  )].join('\n\n');
}
