# Zazzo's Catering Inbox Briefing

Texts you a short catering/banquet inbox briefing at 9am, noon, and ~7pm ET.

## What it does

- Reads the catering inbox (last 60 days by default) via Microsoft Graph.
- Groups messages by sender/thread, counts how many times each person has emailed.
- Checks Sent Items to see if there's already a **real** reply (ignores Autopilot
  auto-responses, so those don't falsely count as "answered").
- Flags anything unanswered 3+ days as "at risk of losing the business."
- Sends the whole thing to Claude to write a short, texting-length summary.
- Emails it to the owner via the same Microsoft 365 connection (no separate service needed).

Each briefing (morning/noon/evening) is tuned to emphasize what's relevant for
that time of day — overnight activity in the morning, what's new since the
last check at noon, and what's still unanswered/urgent before close in the
evening.

## What's already done

- Netlify project created (`zazzos-catering-inbox`).
- All function code written: scheduling, Graph queries, autopilot detection,
  unanswered/at-risk logic, AI summarization, SMS sending.
- Uses Netlify Blobs to remember the last run (no extra database needed).

## What's left — all just filling in credentials, no more coding

Nothing here has to be built by hand — it's entering values into Netlify's
environment variables once each account is set up. Set these in
**Netlify → Project configuration → Environment variables**:

| Variable | Where it comes from |
|---|---|
| `MS_TENANT_ID` | Azure AD / Microsoft 365 admin — app registration |
| `MS_CLIENT_ID` | Same app registration |
| `MS_CLIENT_SECRET` | Same app registration |
| `MAILBOX_ADDRESS` | The catering inbox address (e.g. catering@zazzos.com) |
| `ANTHROPIC_API_KEY` | console.anthropic.com — API key (already set ✅) |
| `OWNER_EMAIL` | Where the briefing gets sent |

Note: the Microsoft app registration needs **Mail.Send** (application) permission
in addition to Mail.Read, since the briefing now goes out through the same
mailbox connection rather than a separate texting service.

Optional tuning:

| Variable | Default | Purpose |
|---|---|---|
| `LOOKBACK_DAYS` | `60` | How far back to scan for unanswered threads |
| `AT_RISK_DAYS` | `3` | Days unanswered before something is flagged "at risk" |
| `AUTOPILOT_MARKERS` | (none) | Comma-separated text that appears in Autopilot's auto-replies, once we know its signature — helps tell real replies from auto-replies |

## Microsoft 365 app registration (the one step that needs you)

This is the piece flagged for later — Anthropic's Claude can't click through
your Microsoft 365 admin console for you. Broadly: register an app in Azure
AD, grant it `Mail.Read` and `Mail.Send` **application** permissions (admin
consent required), and — recommended — scope it to just the catering mailbox
with an Application Access Policy so it can't touch any other inbox. Happy to
walk through this step-by-step whenever you're ready to do it live.

## A quick note on the 9am/12pm/7pm schedule

Netlify's scheduler runs on UTC, and the three function files convert that to
Eastern time assuming daylight saving (EDT, UTC-4), which is correct right
now. Each file has a one-line comment noting the UTC time to switch to for
winter (EST, UTC-5) — a one-character edit twice a year, or we can automate
that later if it becomes annoying.
