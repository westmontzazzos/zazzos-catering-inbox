// Sends the structured thread data to Claude and gets back a short,
// text-message-friendly briefing.
//
// Required env var: ANTHROPIC_API_KEY

const PERIOD_FRAMING = {
  morning:
    "This is the 9am briefing. Emphasize anything that came in overnight or after yesterday's closing briefing.",
  noon:
    "This is the noon briefing, sent after the lunch rush when the owner has time to respond. Emphasize what's new since the 9am briefing and anything worth calling back today.",
  evening:
    "This is the ~7pm briefing, sent after the dinner rush before the owner heads home. Emphasize anything urgent, and any inquiry at risk of being lost if not answered today.",
};

export async function generateBriefing(threadSummaries, period) {
  const apiKey = Netlify.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    throw new Error("Missing ANTHROPIC_API_KEY env var.");
  }

  if (threadSummaries.length === 0) {
    return "Catering inbox: nothing new or outstanding right now. All caught up.";
  }

  const top = threadSummaries.slice(0, 12); // keep the prompt focused

  const dataForModel = top.map((t) => ({
    sender: t.senderName,
    timesEmailed: t.timesEmailed,
    daysSinceLastEmail: t.daysSinceLastInbound,
    alreadyReplied: t.hasRealReply,
    atRiskOfLosingBusiness: t.atRisk,
    isNewSinceLastBriefing: t.isNew,
    subject: t.latestSubject,
    preview: t.latestPreview,
  }));

  const systemPrompt = `You write short SMS briefings for a busy restaurant owner about their catering/banquet inbox. ${PERIOD_FRAMING[period] || ""}
Rules:
- Max ~700 characters total, plain text, no markdown.
- Lead with a one-line headline (counts of new / at-risk).
- Then list only the threads that matter (at-risk first, then new/unreplied), one short line each: who, what they want, how long it's been waiting.
- Skip threads that are already answered and not at risk.
- If truly nothing needs attention, say so in one line.
- No preamble, no sign-off, no "here is your briefing" — just the content.`;

  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 400,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: `Catering inbox thread data (JSON):\n${JSON.stringify(dataForModel, null, 2)}`,
        },
      ],
    }),
  });

  if (!resp.ok) {
    throw new Error(`Anthropic API error: ${resp.status} ${await resp.text()}`);
  }

  const data = await resp.json();
  const text = data.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n")
    .trim();

  return text || "Catering inbox briefing: unable to generate summary this run.";
}
