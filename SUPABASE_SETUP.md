# Perkpath authentication setup

Guest access works immediately. Supabase handles email delivery, Google authentication, and browser sessions. Perkpath stores wallet data and preferences locally under the Supabase user ID. They do not sync between devices.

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

## 2. Send six-digit email codes

1. Under **Authentication → Sign In / Providers → Email**, enable email sign-in. Allow new users to sign up if first-time visitors should be able to register. Set **Email OTP Length** to **6** and choose an expiry time. Save.
2. Under **Authentication → Emails → Templates**, edit **Magic Link**. Use the token variable below in place of the link. If email confirmation is enabled, include the same code in **Confirm signup** so first-time users also receive it. Changing a shared template affects other apps on the same Supabase project.

```html
<h2>Sign in to Perkpath</h2>
<p>Enter this six-digit code in Perkpath.</p>
<p style="font-size:28px;letter-spacing:5px"><strong>{{ .Token }}</strong></p>
<p>If you did not request a code, ignore this email.</p>
```

3. Under **Authentication → Rate Limits**, check the interval for repeated OTP requests. The app waits 30 seconds before enabling resend. If your project enforces a longer delay, that limit still applies. Set the interval to 30 seconds if available and appropriate for your project.
4. For delivery to the public, configure **Authentication → Emails → SMTP Settings** with a verified sender and a custom SMTP provider. Supabase's built-in mailer is for limited testing and typically restricts delivery to project team addresses.

## 3. Enable Google

1. In Supabase, open **Authentication → Sign In / Providers → Google** and copy the callback URL. For a standard project it looks like `https://pscmrwqqpslavitoxedh.supabase.co/auth/v1/callback`.
2. In [Google Cloud](https://console.cloud.google.com/), select a project. Configure the Google Auth Platform branding, audience and consent screen. For external testing, add the Google accounts that will test the app.
3. Create an OAuth client of type **Web application**. Add the app origins under **Authorized JavaScript origins**, for example `http://localhost:3000` and your HTTPS origin without paths or trailing slashes. Under **Authorized redirect URIs**, paste the exact Supabase callback URL from step 1.
4. In the Supabase Google provider settings, enable Google, enter the Google client ID and secret, then save. Keep the secret in Supabase. Publish the consent screen when ready for public access.

## 4. Verify the deployment

- Visit the app root in a fresh browser or use `/#SignIn`. Send a code, try an incorrect code, then verify the newest valid code. Check that the sender, six digits and expiry match your settings.
- Complete Language → Cards → Location → Preferences. Refresh and confirm that the same profile stays signed in. Sign out, then repeat with Google. Verify the email in **Authentication → Users**.
- Select **Look around without an account**. The same four steps should appear with a separate guest profile. Signing out ends this browser's Supabase session. Local data stays on the device until deleted.
- For local regression testing, run `python3 tests/auth.py` with Chromium and Playwright installed. This uses the installed Supabase SDK with simulated network responses and sends no email.

[Supabase email OTP documentation](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Google OAuth setup](https://supabase.com/docs/guides/auth/social-login/auth-google) · [SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp)

## Troubleshoot email delivery with Resend

If the email code request returns HTTP 500 with “Error sending magic link email”, inspect the matching event in [Supabase Auth logs](https://supabase.com/dashboard/project/pscmrwqqpslavitoxedh/logs/auth-logs). Supabase uses the passwordless email flow for both magic links and codes. This error occurs before the user can verify a code. Check the SMTP response and the matching [Resend email event](https://resend.com/emails).

- Set the host to `smtp.resend.com`, the port to `587` with STARTTLS or `465` with implicit TLS, and the username to `resend`. The SMTP password is a Resend API key allowed to send from the selected domain. Save it only in Supabase.
- Check the sender address in Supabase against the exact verified domain or subdomain in Resend. The built-in `onboarding@resend.dev` sender can only deliver to the Resend account owner. To reach other users, verify your own sending domain and use an address on that domain.
- If the log reports an authentication error, check the SMTP username and API key. If it reports a sender restriction, check the domain and sender. If it reports a quota, check Resend limits. Inspect any template errors before changing SMTP settings.
- Check both email templates for `{{ .Token }}` and the six-digit length after delivery succeeds. Never share an OTP, API key or SMTP password in a support message.
