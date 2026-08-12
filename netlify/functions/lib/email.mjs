// Sends the briefing as an email via Microsoft Graph, using the same
// catering mailbox connection (no separate service/account needed).
//
// Requires the app registration to also have Mail.Send (application)
// permission, admin-consented, in addition to Mail.Read.
//
// Required env var: OWNER_EMAIL — where the briefing should land.

import { getAccessToken } from "./graph.mjs";

const GRAPH_BASE = "https://graph.microsoft.com/v1.0";

const PERIOD_LABEL = {
  morning: "Morning Briefing (9am)",
  noon: "Midday Briefing (Noon)",
  evening: "Evening Briefing (7pm)",
};

export async function sendBriefingEmail(bodyText, period) {
  const mailbox = Netlify.env.get("MAILBOX_ADDRESS");
  const ownerEmail = Netlify.env.get("OWNER_EMAIL");

  if (!mailbox || !ownerEmail) {
    throw new Error("Missing MAILBOX_ADDRESS or OWNER_EMAIL env var.");
  }

  const token = await getAccessToken();
  const subject = `Catering Inbox — ${PERIOD_LABEL[period] || period}`;

  const resp = await fetch(
    `${GRAPH_BASE}/users/${encodeURIComponent(mailbox)}/sendMail`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: {
          subject,
          body: { contentType: "Text", content: bodyText },
          toRecipients: [{ emailAddress: { address: ownerEmail } }],
        },
        saveToSentItems: false,
      }),
    }
  );

  if (!resp.ok) {
    throw new Error(`Graph sendMail failed: ${resp.status} ${await resp.text()}`);
  }
}
