import { getStore } from "@netlify/blobs";
import { fetchInboxMessages, fetchSentMessages } from "./graph.mjs";
import { buildThreadSummaries, lookbackSinceISO } from "./analyze.mjs";
import { generateBriefing } from "./summarize.mjs";
import { sendBriefingEmail } from "./email.mjs";

function blobStore() {
  // Global store since this data isn't deploy-specific.
  return getStore("catering-briefing-state");
}

export async function runBriefing(period) {
  const store = blobStore();
  const state = (await store.get("last-run", { type: "json" })) || {};
  const previousRunISO = state.lastRunAt || null;

  const since = lookbackSinceISO();
  const [inboxMessages, sentMessages] = await Promise.all([
    fetchInboxMessages(since),
    fetchSentMessages(since),
  ]);

  const threadSummaries = buildThreadSummaries(
    inboxMessages,
    sentMessages,
    previousRunISO
  );

  const outstanding = threadSummaries.filter((t) => !t.hasRealReply);

  const briefingText = await generateBriefing(outstanding, period);
  await sendBriefingEmail(briefingText, period);

  await store.setJSON("last-run", {
    lastRunAt: new Date().toISOString(),
    period,
    outstandingCount: outstanding.length,
    atRiskCount: outstanding.filter((t) => t.atRisk).length,
  });

  return { briefingText, outstandingCount: outstanding.length };
}
