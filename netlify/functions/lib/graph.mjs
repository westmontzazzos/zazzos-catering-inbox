// Microsoft Graph client — reads the catering inbox via app-only (client credentials) auth.
//
// Required environment variables (set in Netlify once the Microsoft 365 app
// registration is done — this is the "connect the inbox" step the owner does):
//   MS_TENANT_ID       - Azure AD tenant ID
//   MS_CLIENT_ID       - App registration (client) ID
//   MS_CLIENT_SECRET   - App registration client secret
//   MAILBOX_ADDRESS    - The catering inbox address, e.g. catering@zazzos.com
//
// The app registration needs Microsoft Graph *application* permission
// Mail.Read (admin-consented), scoped to just this mailbox via an
// application access policy if you want to restrict it (recommended).

const GRAPH_BASE = "https://graph.microsoft.com/v1.0";

let cachedToken = null;
let cachedTokenExpiry = 0;

export async function getAccessToken() {
  const now = Date.now();
  if (cachedToken && now < cachedTokenExpiry - 60_000) {
    return cachedToken;
  }

  const tenantId = Netlify.env.get("MS_TENANT_ID");
  const clientId = Netlify.env.get("MS_CLIENT_ID");
  const clientSecret = Netlify.env.get("MS_CLIENT_SECRET");

  if (!tenantId || !clientId || !clientSecret) {
    throw new Error(
      "Missing MS_TENANT_ID / MS_CLIENT_ID / MS_CLIENT_SECRET env vars — Microsoft 365 app registration not yet connected."
    );
  }

  const resp = await fetch(
    `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        scope: "https://graph.microsoft.com/.default",
        grant_type: "client_credentials",
      }),
    }
  );

  if (!resp.ok) {
    throw new Error(`Graph auth failed: ${resp.status} ${await resp.text()}`);
  }

  const data = await resp.json();
  cachedToken = data.access_token;
  cachedTokenExpiry = now + data.expires_in * 1000;
  return cachedToken;
}

async function graphGet(path) {
  const token = await getAccessToken();
  const results = [];
  let url = `${GRAPH_BASE}${path}`;

  while (url) {
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) {
      throw new Error(`Graph request failed: ${resp.status} ${await resp.text()}`);
    }
    const data = await resp.json();
    results.push(...(data.value || []));
    url = data["@odata.nextLink"] || null;
  }

  return results;
}

// Pulls inbox messages received since `sinceISODate`, including the headers
// needed to detect autoreplies (Auto-Submitted) and thread them for
// answered/unanswered detection (conversationId).
export async function fetchInboxMessages(sinceISODate) {
  const mailbox = requireMailbox();
  const select =
    "id,subject,from,receivedDateTime,conversationId,bodyPreview,internetMessageHeaders";
  const filter = `receivedDateTime ge ${sinceISODate}`;
  const path =
    `/users/${encodeURIComponent(mailbox)}/mailFolders/inbox/messages` +
    `?$select=${select}&$filter=${encodeURIComponent(filter)}` +
    `&$orderby=receivedDateTime desc&$top=999`;
  return graphGet(path);
}

// Pulls Sent Items since `sinceISODate` — used to determine whether a given
// conversationId already has a real reply from the restaurant.
export async function fetchSentMessages(sinceISODate) {
  const mailbox = requireMailbox();
  const select = "id,subject,sentDateTime,conversationId,toRecipients";
  const filter = `sentDateTime ge ${sinceISODate}`;
  const path =
    `/users/${encodeURIComponent(mailbox)}/mailFolders/sentitems/messages` +
    `?$select=${select}&$filter=${encodeURIComponent(filter)}` +
    `&$orderby=sentDateTime desc&$top=999`;
  return graphGet(path);
}

function requireMailbox() {
  const mailbox = Netlify.env.get("MAILBOX_ADDRESS");
  if (!mailbox) {
    throw new Error("Missing MAILBOX_ADDRESS env var — set it to the catering inbox address.");
  }
  return mailbox;
}
