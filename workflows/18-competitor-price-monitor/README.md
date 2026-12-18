# Competitor price monitor

Checks competitor prices every day and alerts you when they move.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

> **Public pages only.** Only check pages that are publicly available without logging in. Read and respect each site's terms of service and `robots.txt`. Keep it slow and light: this workflow fetches one page at a time with a pause, checks each product once a day, and stores results so pages are not fetched again for the same day (that is the cache). Stop monitoring any site that asks you to.

## What it does
1. Every morning, n8n reads the price history and your product list from Google Sheets.
2. Each active product page is fetched, one at a time, with a pause between pages.
3. The price is read using the CSS selector (for web pages) or JSON path (for JSON responses) you gave for that product.
4. Each price is compared with the last saved one, and today's prices are added to the history.
5. Changes of at least your alert percentage are sent to Slack and email.
6. Every Monday, Claude writes a short summary of the week's price moves for Slack.

## Diagram

```mermaid
flowchart LR
  n0(["Every day at 07:00"])
  n1["Read price history"]
  n2["Read product list"]
  n3["Only active products"]
  n4["One product at a time"]
  n5["Fetch product page"]
  n6{"JSON or web page?"}
  n7["Read price from JSON"]
  n8["Read price from HTML"]
  n9["Clean the price"]
  n10["Polite pause"]
  n11["Compare with last price"]
  n12["Append today's prices"]
  n13["Change over the limit?"]
  n14["Bundle the alerts"]
  n15["Alert price changes in Slack"]
  n16["Email price alert"]
  n17(["Every Monday at 08:00"])
  n18["Read price history for the week"]
  n19["Roll up the week"]
  n20["Write weekly summary with Claude"]
  n21[/"Claude chat model"/]
  n22["Post weekly summary to Slack"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 --> n4
  n4 -->|"done"| n11
  n4 -->|"loop"| n5
  n5 --> n6
  n6 -->|"yes"| n7
  n6 -->|"no"| n8
  n7 --> n9
  n8 --> n9
  n9 --> n10
  n10 --> n4
  n11 --> n12
  n11 --> n13
  n13 --> n14
  n14 --> n15
  n14 --> n16
  n17 --> n18
  n18 --> n19
  n19 --> n20
  n20 --> n22
  n21 -.->|"model"| n20
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Products**: `Product`, `URL`, `Selector Type`, `Selector`, `Active`
   - **Price History**: `Date`, `Product`, `URL`, `Price`, `Previous Price`, `Change %`, `Status`
2. **Credentials in n8n:** Google Sheets OAuth2 API (Read price history, Read product list, Append today's prices, Read price history for the week); Slack API (Alert price changes in Slack, Post weekly summary to Slack); Gmail OAuth2 API (Email price alert); Anthropic (Claude chat model).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `FETCH_DELAY_SECONDS`, `GOOGLE_SHEET_ID`, `PRICE_ALERT_EMAIL_TO`, `PRICE_CHANGE_ALERT_PERCENT`, `SLACK_CHANNEL`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
5. Test it (below), then publish.

## Test it
The sample pages are fictional. Serve them locally, import `products.csv` into **Products** and `price-history.csv` into **Price History**, set `FETCH_DELAY_SECONDS=1`, then click **Execute workflow** on the daily branch:

```bash
cd sample-data && python3 -m http.server 8000
# n8n must be able to reach this machine at localhost:8000
```

**Expected result**
- Two active products are checked (Competitor C is inactive).
- Competitor A: the `.price` selector reads $79.99, down from 89.99 = -11.11%.
- Competitor B: the JSON path `offers.price` reads 24.95, up from 24.50 = +1.84%.
- Both are added to **Price History**. With `PRICE_CHANGE_ALERT_PERCENT=5`, only Competitor A is alerted: "▼ Sonic toothbrush (Competitor A): 89.99 → 79.99 (-11.11%)" in Slack and email.
- The weekly branch rolls up each product's first and last price for the week and posts Claude's summary.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Sheets, Slack, Gmail and Claude steps retry 3 times, 2 seconds apart, and each page fetch retries 3 times.
- A page that still cannot be read is saved with Status `could not read price` instead of stopping the run, so you can spot changed layouts.
- Anything else that fails is reported by **05 Global error handler**.

## Other uses
- Change the alert threshold, or alert only on drops, in **Change over the limit?**.
- Track stock status as well as price with a second selector.
- Increase `FETCH_DELAY_SECONDS` for sites that ask for slower crawling.
- Send alerts to a pricing channel or a Google Chat space instead.
