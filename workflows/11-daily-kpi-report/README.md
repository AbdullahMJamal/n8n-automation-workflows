# Daily KPI report

Sends a 5-line summary of yesterday's numbers every morning at 8.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. Every day at 8:00, n8n reads the **Daily KPIs** tab in Google Sheets.
2. It finds yesterday's row and works out the average of the 7 days before.
3. Claude writes exactly 5 short lines: leads, bookings, revenue, the biggest change, and one suggestion.
4. The summary is emailed and posted to Slack.

## Diagram

```mermaid
flowchart LR
  n0(["Every day at 08:00"])
  n1["Read Daily KPIs sheet"]
  n2["Pick numbers for yesterday"]
  n3["Write 5-line summary with Claude"]
  n4[/"Claude chat model"/]
  n5["Email the daily report"]
  n6["Post report to Slack"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 --> n5
  n3 --> n6
  n4 -.->|"model"| n3
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Daily KPIs**: `Date`, `Leads`, `Bookings`, `Revenue`
2. **Credentials in n8n:** Google Sheets OAuth2 API (Read Daily KPIs sheet); Anthropic (Claude chat model); Gmail OAuth2 API (Email the daily report); Slack API (Post report to Slack).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `GOOGLE_SHEET_ID`, `REPORT_EMAIL_TO`, `SLACK_CHANNEL`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
5. Test it (below), then publish.

## Test it
Import `sample-data/daily-kpis.csv` into the **Daily KPIs** tab. Change the last row's date to yesterday (format `YYYY-MM-DD`, stored as plain text), then click **Execute workflow**.

**Expected result**
- **Pick numbers for yesterday** outputs leads 19, bookings 9, revenue 1720, with 7-day averages of 12.14 leads, 5.43 bookings and 1037.14 revenue.
- An email titled "Daily KPIs for <yesterday>" and a Slack post with the same 5 lines.
- If yesterday's row is missing, the run stops with "No row for <date> in the Daily KPIs tab" and **05 Global error handler** tells you.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Sheets, Claude, Gmail and Slack retry 3 times, 2 seconds apart.
- A missing row is treated as an error on purpose, so you hear about it instead of getting an empty report.
- Anything that fails is reported by **05 Global error handler**.

## Other uses
- Set the timezone in **Workflow settings → Timezone** so 8:00 means 8:00 for you.
- Add columns (calls, no-shows, ad spend) to the sheet, the Code node and the prompt.
- Send on weekdays only by changing the schedule to a cron expression such as `0 8 * * 1-5`.
- Pull numbers straight from your CRM or booking system instead of a sheet.
