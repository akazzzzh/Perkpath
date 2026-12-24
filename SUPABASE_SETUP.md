# Perkpath authentication setup

Guest access works immediately. Supabase handles Google authentication, and browser sessions. Perkpath stores wallet data and preferences locally under the Supabase user ID. They do not sync between devices.

## Redirects for the current preview

In [Supabase URL Configuration](https://supabase.com/dashboard/project/pscmrwqqpslavitoxedh/auth/url-configuration), add this exact **Redirect URL**. Use the same value for **Site URL** if the preview is your primary site. Keep an existing production Site URL if you have one.

`https://5f261c9b84ec81919b7f5e6d4f64c1ce--3000--preview.chatgpt.site/`

In Google Cloud, use the following **Authorized redirect URI**.

`https://pscmrwqqpslavitoxedh.supabase.co/auth/v1/callback`

Use this **Authorized JavaScript origin** without a trailing slash.

`https://5f261c9b84ec81919b7f5e6d4f64c1ce--3000--preview.chatgpt.site`

The workspace already has the public key in its ignored `.env`. Follow step 1 for fresh installations. Use a permanent deployment URL when sharing the app with public users.

## 1. Connect the project

1. Open the [Supabase dashboard](https://supabase.com/dashboard), select your project and open **Connect**. Copy the Project URL and publishable key. Under **Project Settings → API Keys**, a legacy **anon** key also works.
2. Copy `.env.example` to `.env` next to `server.mjs`. Fill in both values.

```dotenv
VITE_SUPABASE_URL=https://pscmrwqqpslavitoxedh.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_PUBLISHABLE_OR_ANON_KEY
```

Only use a public key. Both settings are sent to the browser. Never put a Supabase secret key, service-role key, SMTP password, or Google client secret in these variables.

3. Run `npm ci` and `npm start` with Node 22.13 or later. Restart the server whenever you change the environment. For a hosted deployment, set the same variables on the Node service. Perkpath reads them at startup even though their names begin with VITE.
4. Under **Authentication → URL Configuration**, set **Site URL** to your primary app origin. In **Redirect URLs**, add the exact app root URLs that you use, including the trailing slash. Perkpath returns to the root before opening the preferences screen.

| Environment | Supabase redirect URL |
| --- | --- |
| Local | `http://localhost:3000/` |
| Current Cloud preview | `https://5f261c9b84ec81919b7f5e6d4f64c1ce--3000--preview.chatgpt.site/` |
| Production | Your deployed HTTPS app URL ending in `/` |

For the Cloud preview, use the URL shown in the address bar if it changes. Open the app in a standalone browser tab for Google sign-in. Use the same host throughout the flow so the browser can retrieve the PKCE verifier.

## 2. Enable Google

1. In Supabase, open **Authentication → Sign In / Providers → Google** and copy the callback URL. For a standard project it looks like `https://pscmrwqqpslavitoxedh.supabase.co/auth/v1/callback`.
2. In [Google Cloud](https://console.cloud.google.com/), select a project. Configure the Google Auth Platform branding, audience and consent screen. For external testing, add the Google accounts that will test the app.
3. Create an OAuth client of type **Web application**. Add the app origins under **Authorized JavaScript origins**, for example `http://localhost:3000` and your HTTPS origin without paths or trailing slashes. Under **Authorized redirect URIs**, paste the exact Supabase callback URL from step 1.
4. In the Supabase Google provider settings, enable Google, enter the Google client ID and secret, then save. Keep the secret in Supabase. Publish the consent screen when ready for public access.

## 3. Verify the deployment

- Visit the app root in a fresh browser or use `/#SignIn`. Select **Continue with Google**.
- Complete Language → Cards → Location → Preferences. Refresh and confirm that the same profile stays signed in. Sign out, then repeat with Google. Verify the email in **Authentication → Users**.
- Select **Look around without an account**. The same four steps should appear with a separate guest profile. Signing out ends this browser's Supabase session. Local data stays on the device until deleted.
- For local regression testing, run `python3 tests/auth.py` with Chromium and Playwright installed. This uses the installed Supabase SDK with simulated network responses and sends no email.

[Google OAuth setup](https://supabase.com/docs/guides/auth/social-login/auth-google)
