let promptEvent;
const standalone = matchMedia("(display-mode: standalone)");
let installed = standalone.matches || navigator.standalone;

if (isSecureContext && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(console.warn);

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  promptEvent = event;
});
window.addEventListener("appinstalled", () => {
  installed = true;
  promptEvent = null;
  document.querySelector(".installAction")?.remove();
});

export function mountInstall(app, menu, ta, dialog) {
  if (installed || standalone.matches) return;
  const anchor = app.querySelector(
    menu
      ? '.page a[href="#SettingsLanguage"]'
      : '.page nav a[href="#SettingsAbout"]',
  );
  if (!anchor) return;
  const label = ta ? "Perkpath நிறுவு" : "Install Perkpath";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "installAction row " + (menu ? "li" : "n2");
  button.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg><span>${label}</span>`;
  anchor.before(button);
  button.onclick = async () => {
    if (promptEvent) {
      const event = promptEvent;
      promptEvent = null;
      try {
        await event.prompt();
        await event.userChoice;
        return;
      } catch {
        // A browser can withdraw the prompt after another tab installs the app.
      }
    }
    const ua = navigator.userAgent;
    const ios =
      /iPhone|iPad|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const say = (en, tamil) => (ta ? tamil : en);
    let help;
    if (!isSecureContext)
      help = say(
        "Open Perkpath over HTTPS to install it.",
        "நிறுவ Perkpath-ஐ HTTPS வழியாகத் திறக்கவும்.",
      );
    else if (ios)
      help = say(
        "Open Perkpath in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.",
        "Safari-யில் Perkpath-ஐத் திறந்து பகிர் → முகப்புத் திரையில் சேர் என்பதைத் தேர்ந்தெடுக்கவும். இணையச் செயலியாகத் திறக்கும் விருப்பம் இருந்தால் அதை இயக்கி சேர் என்பதைத் தட்டவும்.",
      );
    else if (/Android/.test(ua))
      help = say(
        "In Chrome, tap ⋮ → Add to Home screen, then choose Install or Create shortcut.",
        "Chrome-இல் ⋮ → முகப்புத் திரையில் சேர் → நிறுவு அல்லது குறுக்குவழியை உருவாக்கு என்பதைத் தேர்ந்தெடுக்கவும்.",
      );
    else if (/Macintosh/.test(ua) && !/Chrome|Edg/.test(ua))
      help = say(
        "In Safari, choose File → Add to Dock, then click Add.",
        "Safari-யில் File → Add to Dock → Add என்பதைத் தேர்ந்தெடுக்கவும்.",
      );
    else
      help = say(
        "Open Perkpath in Chrome or Edge. Click the install icon in the address bar or find Install Perkpath in the browser menu. If already installed, open it from your apps.",
        "Chrome அல்லது Edge-இல் முகவரிப் பட்டியில் நிறுவு சின்னத்தை அல்லது உலாவி மெனுவில் Install Perkpath என்பதைத் தேர்ந்தெடுக்கவும். ஏற்கெனவே நிறுவியிருந்தால் உங்கள் செயலிகளில் திறக்கவும்.",
      );
    dialog(label, `<p>${help}</p>`);
  };
}
