# FORECASTRA — Google sign-in setup

FORECASTRA uses Supabase Auth with Google OAuth. The website has one sign-in option: **Continue with Google**. A Google account/Gmail address is used; a ChatGPT account is not an OAuth provider for this login flow.

## 1. Google Cloud OAuth client

Create an OAuth 2.0 Client ID of type **Web application** in the Google Cloud project used by FORECASTRA.

Authorized JavaScript origin:

`https://muhamadroshan07-coder.github.io`

Authorized redirect URI (Supabase callback):

`https://jmwvpdpefpwybmgrywnt.supabase.co/auth/v1/callback`

Keep the client secret private. Do not commit it to GitHub, put it in `docs/config.js`, or send it in chat.

## 2. Supabase Auth provider

In Supabase Dashboard → Authentication → Providers → Google:

1. Enable Google.
2. Enter the Google OAuth Client ID and Client Secret.
3. Save the provider configuration.

In Authentication → URL Configuration:

- Site URL: `https://muhamadroshan07-coder.github.io/FORECASTRA/`
- Add this exact redirect URL to the allow-list: `https://muhamadroshan07-coder.github.io/FORECASTRA/`

The frontend passes the current GitHub Pages URL as the OAuth redirect target.

## 3. Expected behaviour

- Visitors see the Google sign-in gate.
- Successful Google sign-in returns to FORECASTRA and opens the workspace.
- The signed-in Google email is shown in the top bar.
- Sign out returns to the sign-in gate.
- No automatic email notifications or email-sending workflow is included.

## 4. Verification checklist

- Google provider is enabled in Supabase.
- Google Cloud redirect URI matches the Supabase callback exactly.
- GitHub Pages URL is listed in Supabase's redirect allow-list.
- Test sign-in, page refresh (session persistence), and sign-out.
- Confirm the OAuth consent screen is configured for the intended audience before public release.

Google OAuth cannot complete until the Client ID/Secret and Supabase provider settings above are supplied in their respective dashboards.