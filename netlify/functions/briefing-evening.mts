import type { Config } from "@netlify/functions";
import { runBriefing } from "./lib/briefing.mjs";

// 7:00 PM Eastern. 23:00 UTC = 7pm EDT (summer). Shift to 00:00 UTC (next
// day) for EST (winter) — see note in briefing-morning.mts about DST.
export default async () => {
  const result = await runBriefing("evening");
  console.log(`Evening briefing sent. Outstanding: ${result.outstandingCount}`);
};

export const config: Config = {
  schedule: "0 23 * * *",
};
