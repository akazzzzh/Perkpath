// The SDK owns the persisted session, refresh lock and cross-tab notifications.
export async function startAuth(config) {
  const url = new URL(location.href);
  const code = url.searchParams.get("code");
  const error = url.searchParams.has("error") || /^#error=/.test(url.hash);
  let client = null,
    session = null,
    failed = !!error;
  if (config) {
    try {
      client = window.supabase.createClient(config.url, config.key, {
        auth: {
          flowType: "pkce",
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      });
      if (code && !error) {
        const result = await client.auth.exchangeCodeForSession(code);
        failed = !!result.error || !result.data.session;
      }
      session = (await client.auth.getSession()).data.session;
      if (session) {
        const {data,error} = await client.auth.getUser();
        if (!error && data.user) session = {...session,user:data.user};
      }
    } catch {
      failed = true;
    }
  }
  if (code || error) {
    history.replaceState(
      null,
      "",
      url.pathname + (session && !failed ? ((session.user.user_metadata?.perkpath_onboarded || localStorage.getItem("pp-onboarded-"+session.user.id)) ? "#Main" : "#SetupLanguage") : "#SignIn"),
    );
    failed = failed || !session;
  }
  return { client, user: session?.user || null, failed };
}

const pendingKey = "pp-pending-otp";
export function clearPending() {
  sessionStorage.removeItem(pendingKey);
}
function pending() {
  try {
    return JSON.parse(sessionStorage.getItem(pendingKey)) || {};
  } catch {
    return {};
  }
}

export function mountLogin({
  config,
  supabase,
  host,
  verify,
  ta,
  failed,
  guest,
  signedIn,
  go,
}) {
  const say = (en, local) => (ta ? local : en);
  let { email = "", until = 0 } = pending();
  if (verify && !email) {
    history.replaceState(null, "", "#SignIn");
    verify = false;
  }
  const panel = host.querySelector("#email").closest(".col").parentElement;
  const title = panel.querySelector("h1"),
    description = panel.querySelector("h1+p");
  const form = document.createElement("form");
  form.className = "authForm col";
  form.noValidate = true;
  panel.querySelector("#email").closest(".col").replaceWith(form);
  const unavailable = say(
    "Sign-in is unavailable right now. You can continue as a guest.",
    "இப்போது உள்நுழைய முடியவில்லை. விருந்தினராகத் தொடரலாம்.",
  );
  const invalid = say(
    "That code is invalid or expired. Check the latest email or request a new code.",
    "குறியீடு தவறானது அல்லது காலாவதியானது. சமீபத்திய மின்னஞ்சலைப் பார்க்கவும் அல்லது புதிய குறியீட்டைக் கோரவும்.",
  );
  const googleError = say(
    "Google sign-in didn’t finish. Try again or use email.",
    "Google உள்நுழைவு நிறைவடையவில்லை. மீண்டும் முயலவும் அல்லது மின்னஞ்சலைப் பயன்படுத்தவும்.",
  );
  const submitLabel = verify
    ? say("Verify & Sign In", "சரிபார்த்து உள்நுழை")
    : say("Email me a code", "குறியீட்டை மின்னஞ்சலில் அனுப்பு");
  if (verify) {
    title.textContent = say("Check your email", "மின்னஞ்சலைப் பார்க்கவும்");
    description.textContent = say(
      "Enter the 6-digit code sent to " + email,
      email + " முகவரிக்கு அனுப்பிய 6 இலக்கக் குறியீட்டை உள்ளிடுங்கள்",
    );
  } else {
    description.textContent = say(
      "Sign in to explore the benefits on your cards.",
      "உங்கள் அட்டைகளின் சலுகைகளைப் பார்க்க உள்நுழையுங்கள்.",
    );
  }
  description.style.overflowWrap = "anywhere";
  form.innerHTML = `<div class="f"><label for="${verify ? "otp" : "email"}">${verify ? say("6-digit code", "6 இலக்கக் குறியீடு") : say("Email address", "மின்னஞ்சல் முகவரி")}</label>
 ${verify ? '<input id="otp" class="in" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="000000" required>' : '<input id="email" class="in" type="email" autocomplete="email" placeholder="you@example.com" maxlength="254" required>'}
 </div><p class="authError sm" role="alert" id="authError" hidden></p>
 <button class="b p lg" type="submit">${submitLabel}</button>
 ${
   verify
     ? `<div class="row wrap authOptions"><button id="resend" class="lk" type="button"></button><button id="changeEmail" class="lk" type="button">${say("Change email", "மின்னஞ்சலை மாற்று")}</button></div><p class="sm t2" role="status"></p>`
     : `
 <div class="row t3 sm"><span class="g"></span>or<span class="g"></span></div>
 <button class="b lg" id="google" type="button">Continue with Google</button>
 <button class="b q lg" id="guest" type="button">Look around without an account</button>`
 }`;
  const input = form.querySelector("input"),
    alert = form.querySelector("[role=alert]"),
    submit = form.querySelector("button"),
    resend = form.querySelector("#resend");
  input.setAttribute("aria-describedby", "authError");
  function message(text = "") {
    alert.textContent = text;
    alert.hidden = !text;
  }
  if (failed) message(googleError);
  let busy = false,
    interval;
  function countdown() {
    if (!resend) return;
    const seconds = Math.ceil((until - Date.now()) / 1000);
    resend.disabled = busy || seconds > 0;
    if (!busy)
      resend.textContent =
        say("Resend code", "மீண்டும் அனுப்பு") +
        (seconds > 0 ? ` (${seconds}s)` : "");
  }
  function cooldown(address, deadline) {
    email = address;
    until = deadline;
    sessionStorage.setItem(pendingKey, JSON.stringify({ email, until }));
  }
  function authFailure(err, button) {
    if (err?.status === 429)
      return say(
        "Too many requests. Wait a minute before trying again.",
        "பல கோரிக்கைகள் அனுப்பப்பட்டுள்ளன. ஒரு நிமிடம் கழித்து முயலுங்கள்.",
      );
    if (
      err?.status === 0 ||
      err?.name === "TypeError" ||
      err?.name === "TimeoutError"
    )
      return say(
        "Couldn’t reach the sign-in service. Check your connection or open Perkpath in a browser.",
        "உள்நுழைவுச் சேவையை அணுக முடியவில்லை. இணைய இணைப்பைச் சரிபார்க்கவும் அல்லது உலாவியில் Perkpath-ஐத் திறக்கவும்.",
      );
    if (button.id === "google") return googleError;
    if (
      err?.code === "otp_expired" ||
      (verify &&
        button === submit &&
        [400, 401, 403, 422].includes(err?.status))
    )
      return invalid;
    if (err?.code === "email_address_invalid")
      return say(
        "Enter a valid email address.",
        "சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.",
      );
    if (
      err?.code === "email_address_not_authorized" ||
      /error sending|smtp|sending.*email/i.test(err?.message || "")
    )
      return say(
        "The email service couldn’t send your code. Try again later or use Google sign-in.",
        "மின்னஞ்சல் சேவையால் குறியீட்டை அனுப்ப முடியவில்லை. பிறகு முயலுங்கள் அல்லது Google மூலம் உள்நுழையுங்கள்.",
      );
    if (err?.status >= 500)
      return say(
        "The sign-in service encountered an error. Try again later.",
        "உள்நுழைவுச் சேவையில் பிழை ஏற்பட்டது. பிறகு மீண்டும் முயலுங்கள்.",
      );
    return unavailable;
  }
  async function request(button, loading, task) {
    if (busy) return;
    if (!supabase) return message(unavailable);
    message();
    busy = true;
    const label = button.textContent;
    button.textContent = loading;
    form.setAttribute("aria-busy", "true");
    for (const n of form.elements) n.disabled = true;
    try {
      await task();
    } catch (err) {
      message(authFailure(err, button));
    } finally {
      busy = false;
      button.textContent = label;
      form.removeAttribute("aria-busy");
      for (const n of form.elements) n.disabled = false;
      countdown();
      if (!alert.hidden) {
        input.focus();
        if (verify) input.select();
      }
    }
  }
  function send(address, button) {
    if (email === address && Date.now() < until) return go("SignInCode");
    if (verify) form.querySelector("[role=status]").textContent = "";
    return request(button, say("Sending…", "அனுப்பப்படுகிறது…"), async () => {
      const { error } = await supabase.auth.signInWithOtp({ email: address });
      if (error) throw error;
      cooldown(address, Date.now() + 30000);
      if (!form.isConnected) return;
      if (!verify) return go("SignInCode");
      input.value = "";
      form.querySelector("[role=status]").textContent = say(
        "A new code was sent.",
        "புதிய குறியீடு அனுப்பப்பட்டது.",
      );
    });
  }
  if (verify) {
    input.oninput = () => {
      input.value = input.value.replace(/\D/g, "");
      message();
    };
    input.onpaste = (e) => {
      e.preventDefault();
      input.value = e.clipboardData
        .getData("text")
        .replace(/\s/g, "")
        .replace(/\D/g, "")
        .slice(0, 6);
      message();
    };
    input.focus({ preventScroll: true });
    resend.onclick = () => send(email, resend);
    form.querySelector("#changeEmail").onclick = () => go("SignIn");
    countdown();
    interval = setInterval(countdown, 500);
  } else {
    input.value = email;
    form.querySelector("#guest").onclick = guest;
    const google = form.querySelector("#google");
    google.onclick = () => {
      if (window.self !== window.top) {
        message(
          say(
            "Google sign-in needs a separate browser tab. ",
            "Google மூலம் உள்நுழைய தனி உலாவித் தாவல் தேவை. ",
          ),
        );
        const open = document.createElement("a");
        open.href = location.origin + location.pathname + "#SignIn";
        open.target = "_blank";
        open.rel = "noopener noreferrer";
        open.className = "lk";
        open.textContent = say("Open Perkpath", "Perkpath-ஐத் திற");
        alert.append(open);
        return;
      }
      return request(
        google,
        say("Opening Google…", "Google திறக்கிறது…"),
        async () => {
          // Supabase redirects to a raw error page if the provider is disabled.
          const settings = await fetch(config.url + "/auth/v1/settings", {
            headers: { apikey: config.key },
            cache: "no-store",
            signal: AbortSignal.timeout(4500),
          }).then((r) => (r.ok ? r.json() : null));
          if (!form.isConnected) return;
          if (!settings?.external?.google) {
            return message(
              say(
                "Google sign-in is unavailable. Use an email code or continue as a guest.",
                "Google மூலம் உள்நுழைய முடியவில்லை. மின்னஞ்சல் குறியீட்டைப் பயன்படுத்தவும் அல்லது விருந்தினராகத் தொடரவும்.",
              ),
            );
          }
          const { error } = await supabase.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: location.origin + location.pathname },
          });
          if (error) throw error;
        },
      );
    };
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    if (!input.checkValidity()) {
      message(
        verify
          ? say("Enter all six digits.", "ஆறு இலக்கங்களையும் உள்ளிடவும்.")
          : say(
              "Enter a valid email address.",
              "சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.",
            ),
      );
      input.focus();
      return;
    }
    if (!verify) return send(input.value.trim().toLowerCase(), submit);
    const token = input.value;
    request(submit, say("Verifying…", "சரிபார்க்கப்படுகிறது…"), async () => {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "email",
      });
      if (error) throw error;
      if (!data.session) throw Error();
      signedIn(data.session.user);
    });
  };
  return () => clearInterval(interval);
}
