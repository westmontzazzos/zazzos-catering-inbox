// Detects whether a "sent" message is a real human reply from the restaurant
// or just the Autopilot auto-response, so auto-replies don't count as
// "we already answered this."
//
// Detection order:
//   1. Standard "Auto-Submitted" header (RFC 3834) — most reliable if present.
//   2. Subject-line patterns like "Automatic reply:" / "Auto-Reply:".
//   3. Custom marker configured in the AUTOPILOT_MARKERS env var — a
//      comma-separated list of strings. If any appear in the sent message's
//      subject or body preview, it's treated as an autoresponse.
//      Once we know Autopilot's actual signature (a fixed subject prefix,
//      sender alias, or footer phrase), add it here via that env var —
//      no code change needed.

const SUBJECT_AUTOREPLY_PATTERNS = [
  /^auto(-|\s)?reply/i,
  /^automatic reply/i,
  /^out of office/i,
];

export function isAutoResponse(message) {
  const headers = message.internetMessageHeaders || [];
  const autoSubmitted = headers.find(
    (h) => h.name?.toLowerCase() === "auto-submitted"
  );
  if (autoSubmitted && autoSubmitted.value?.toLowerCase() !== "no") {
    return true;
  }

  const subject = message.subject || "";
  if (SUBJECT_AUTOREPLY_PATTERNS.some((re) => re.test(subject))) {
    return true;
  }

  const markers = (Netlify.env.get("AUTOPILOT_MARKERS") || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (markers.length) {
    const haystack = `${subject} ${message.bodyPreview || ""}`.toLowerCase();
    if (markers.some((m) => haystack.includes(m))) {
      return true;
    }
  }

  return false;
}
