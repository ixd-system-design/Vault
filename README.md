# Vault

Vault is a classroom demo of Auth0 login and a protected API on Netlify. The landing page invites visitors to try the Secret Sauce. Signing in opens the Vault and loads the three original demo items.

## Run locally

1. Install Node.js 22.13 or later. Netlify uses Node.js 24 for this project.
2. Copy `.env.example` to `.env` and fill in the Auth0 settings below.
3. Run `npm ci`, then `npm run dev`. Open the URL printed by Netlify Dev, usually `http://localhost:8888`. Restart Netlify Dev after editing `.env`.

## Configure Auth0

1. Create a **Single Page Application** for Vault. Add the exact local and deployed origins to **Allowed Callback URLs**, **Allowed Logout URLs**, and **Allowed Web Origins**. The callback uses the site root, for example `http://localhost:8888`.
2. Create an Auth0 API with the identifier `/api/secrets` and use RS256 signing. Vault uses this exact identifier as its access token audience. In the API's **Application Access Policy**, choose **Per-app authorization** for **User-Delegated Access**. Authorize the Vault SPA for **User-Delegated Access** on the API's **Application Access** tab. The demo requires no custom scopes. [Auth0 client grants](https://auth0.com/docs/get-started/applications/application-access-to-apis-client-grants)
3. Set `AUTH0_DOMAIN` to the Auth0 domain without `https://` and `AUTH0_CLIENT_ID` to the SPA's client ID. Both are public settings. Auth0's SPA SDK uses Authorization Code with PKCE. [Auth0 SPA SDK](https://auth0.com/docs/libraries/auth0-single-page-app-sdk)

Open `/api/auth-config` on your local site to check whether Netlify Dev loaded the settings. HTTP 200 returns the domain, client ID, and built-in audience. HTTP 503 with `null` means setup is incomplete. After the settings load, test **Log in** to confirm the application and API are configured correctly in Auth0.

## How it works

| Location | Purpose |
| --- | --- |
| `public/` | One HTML page, the original Vault artwork, and browser modules. The `inVault` flag in `script.js` switches between the landing and Vault sections. |
| `netlify/functions/auth-config.js` | Serves the public settings the browser needs to start Auth0. |
| `netlify/functions/secrets.js` | Serves `GET /api/secrets` after the server verifies a user's bearer access token. |
| `server/auth.js` | Checks the token signature, issuer, audience, expiration, and application. |
| `netlify.toml` | Publishes `public/` and bundles the functions. |

Both views use the site root. **Enter Vault** opens Auth0 login for guests and shows the Vault for signed-in users. **Back to home** returns them to the landing page. A visitor without a valid token receives HTTP 401 from `/api/secrets`. Each signed-in user can see the same demo data. The data stays outside the published frontend directory, but anyone with access to this repository can read it in the function source.

## Deploy to Netlify

Connect the repository to a Netlify site. The publish and functions directories are in `netlify.toml`. Add `AUTH0_DOMAIN` and `AUTH0_CLIENT_ID` as regular environment variables with scope available to **Functions**, and register the deployed origin in Auth0.

If you previously set `AUTH0_AUDIENCE` in Netlify, remove it before redeploying. Netlify can still scan for its value if the old variable is marked as a secret.

## Try the demo

1. Open `/api/secrets` directly or run `curl -i http://localhost:8888/api/secrets`. Expect HTTP 401 because a direct request does not attach an access token.
2. Open the home page while signed out and select **Enter Vault**. Complete the login on Auth0 to return to the Vault. Use the browser's Network panel to see the authorized request for the three demo items.
3. Use **Back to home**, then **Enter Vault**. The Vault opens immediately while you’re signed in. After **Log out**, selecting **Enter Vault** starts login again.
