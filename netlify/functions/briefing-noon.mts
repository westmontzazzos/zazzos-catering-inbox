import type { Config } from "@netlify/functions";
import { runBriefing } from "./lib/briefing.mjs";

// 12:00 PM Eastern. 16:00 UTC = noon EDT (summer). Shift to 17:00 UTC for
// EST (winter) — see note in briefing-morning.mts about DST.
export default async () => {
  const result = await runBriefing("noon");
  console.log(`Noon briefing sent. Outstanding: ${result.outstandingCount}`);
};

export const config: Config = {
  schedule: "0 16 * * *",
};
