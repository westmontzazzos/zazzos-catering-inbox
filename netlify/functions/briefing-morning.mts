import type { Config } from "@netlify/functions";
import { runBriefing } from "./lib/briefing.mjs";

// 9:00 AM Eastern. NOTE: cron runs in UTC. 13:00 UTC = 9am EDT (summer).
// During EST (winter, roughly early Nov–early Mar) this will fire at 8am
// local instead of 9am — shift to 14:00 UTC then, or swap to a fixed-offset
// zone if that matters. Flagging here so it doesn't get missed.
export default async () => {
  const result = await runBriefing("morning");
  console.log(`Morning briefing sent. Outstanding: ${result.outstandingCount}`);
};

export const config: Config = {
  schedule: "0 13 * * *",
};
