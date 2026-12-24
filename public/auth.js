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
        const { data, error } = await client.auth.getUser();
        if (!error && data.user) session = { ...session, user: data.user };
      }
    } catch {
      failed = true;
    }
  }
  if (code || error) {
    history.replaceState(
      null,
      "",
      url.pathname +
        (session && !failed
          ? session.user.user_metadata?.perkpath_onboarded ||
            localStorage.getItem("pp-onboarded-" + session.user.id)
            ? "#Main"
            : "#SetupLanguage"
          : "#SignIn"),
    );
    failed = failed || !session;
  }
  return { client, user: session?.user || null, failed };
}

export function mountLogin({ config, supabase, host, ta, failed, guest }) {
  const say = (en, local) => (ta ? local : en);
  const form = host.querySelector(".authForm");
  const description = host.querySelector("h1+p");
  description.textContent = say(
    "Sign in to explore the benefits on your cards.",
    "உங்கள் அட்டைகளின் சலுகைகளைப் பார்க்க உள்நுழையுங்கள்.",
  );
  const unavailable = say(
    "Sign-in is unavailable right now. You can continue as a guest.",
    "இப்போது உள்நுழைய முடியவில்லை. விருந்தினராகத் தொடரலாம்.",
  );
  const googleError = say(
    "Google sign-in didn’t finish. Try again or continue as a guest.",
    "Google உள்நுழைவு நிறைவடையவில்லை. மீண்டும் முயலவும் அல்லது விருந்தினராகத் தொடரவும்.",
  );
  const alert = form.querySelector("#authError");
  function message(text = "") {
    alert.textContent = text;
    alert.hidden = !text;
  }
  if (failed) message(googleError);
  async function request(button, label, run) {
    if (!config || !supabase) return message(unavailable);
    if (button.disabled) return;
    const original = button.textContent;
    button.disabled = true;
    button.textContent = label;
    message();
    try {
      await run();
    } catch {
      message(googleError);
    } finally {
      button.disabled = false;
      button.textContent = original;
    }
  }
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
          return message(unavailable);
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
