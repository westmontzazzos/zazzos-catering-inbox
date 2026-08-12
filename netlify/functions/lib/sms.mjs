// Sends a text message via Twilio's REST API directly (no SDK needed).
//
// Required env vars:
//   TWILIO_ACCOUNT_SID
//   TWILIO_AUTH_TOKEN
//   TWILIO_FROM_NUMBER   - Twilio number, e.g. +12035551234
//   OWNER_PHONE_NUMBER   - where the briefing gets sent, e.g. +12035556789

export async function sendSms(body) {
  const sid = Netlify.env.get("TWILIO_ACCOUNT_SID");
  const token = Netlify.env.get("TWILIO_AUTH_TOKEN");
  const from = Netlify.env.get("TWILIO_FROM_NUMBER");
  const to = Netlify.env.get("OWNER_PHONE_NUMBER");

  if (!sid || !token || !from || !to) {
    throw new Error(
      "Missing Twilio env vars (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, OWNER_PHONE_NUMBER)."
    );
  }

  const resp = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ From: from, To: to, Body: body }),
    }
  );

  if (!resp.ok) {
    throw new Error(`Twilio send failed: ${resp.status} ${await resp.text()}`);
  }

  return resp.json();
}
