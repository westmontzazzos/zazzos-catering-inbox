import { isAutoResponse } from "./autopilot.mjs";

const LOOKBACK_DAYS = Number(Netlify.env.get("LOOKBACK_DAYS") || 60); // ~2 months
const AT_RISK_DAYS = Number(Netlify.env.get("AT_RISK_DAYS") || 3); // no reply in 3+ days = at risk

export function lookbackSinceISO() {
  const d = new Date();
  d.setDate(d.getDate() - LOOKBACK_DAYS);
  return d.toISOString();
}

// Builds one summary object per sender/conversation:
//   { senderName, senderEmail, timesEmailed, firstReceived, lastReceived,
//     latestSubject, latestPreview, daysSinceLastInbound, hasRealReply,
//     atRisk, isNew (received since previous briefing) }
export function buildThreadSummaries(inboxMessages, sentMessages, previousRunISO) {
  const byConversation = new Map();

  for (const msg of inboxMessages) {
    const key = msg.conversationId || msg.id;
    if (!byConversation.has(key)) {
      byConversation.set(key, []);
    }
    byConversation.get(key).push(msg);
  }

  // Map conversationId -> most recent real (non-autopilot) reply time
  const realReplyByConversation = new Map();
  for (const sent of sentMessages) {
    if (isAutoResponse(sent)) continue;
    const key = sent.conversationId;
    const t = new Date(sent.sentDateTime).getTime();
    const prev = realReplyByConversation.get(key);
    if (!prev || t > prev) {
      realReplyByConversation.set(key, t);
    }
  }

  const now = Date.now();
  const summaries = [];

  for (const [conversationId, msgs] of byConversation.entries()) {
    msgs.sort(
      (a, b) => new Date(b.receivedDateTime) - new Date(a.receivedDateTime)
    );
    const latest = msgs[0];
    const earliest = msgs[msgs.length - 1];
    const lastReplyTime = realReplyByConversation.get(conversationId) || null;
    const lastInboundTime = new Date(latest.receivedDateTime).getTime();
    const hasRealReply = !!lastReplyTime && lastReplyTime > lastInboundTime - 1000;

    const daysSinceLastInbound = Math.floor(
      (now - lastInboundTime) / (1000 * 60 * 60 * 24)
    );

    summaries.push({
      conversationId,
      senderName: latest.from?.emailAddress?.name || "Unknown",
      senderEmail: latest.from?.emailAddress?.address || "unknown",
      timesEmailed: msgs.length,
      firstReceived: earliest.receivedDateTime,
      lastReceived: latest.receivedDateTime,
      latestSubject: latest.subject,
      latestPreview: latest.bodyPreview,
      daysSinceLastInbound,
      hasRealReply,
      atRisk: !hasRealReply && daysSinceLastInbound >= AT_RISK_DAYS,
      isNew: previousRunISO
        ? new Date(latest.receivedDateTime) > new Date(previousRunISO)
        : false,
    });
  }

  // Most urgent / most-followed-up-on first
  summaries.sort((a, b) => {
    if (a.atRisk !== b.atRisk) return a.atRisk ? -1 : 1;
    return b.timesEmailed - a.timesEmailed;
  });

  return summaries;
}
