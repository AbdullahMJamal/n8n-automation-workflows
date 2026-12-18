# Lead scoring and CRM sync

Scores every new lead in seconds and flags the hot ones.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Template / demo

## What it does
1. A new lead arrives from your form, ads or another tool.
2. Names, email and website are tidied up.
3. n8n visits the company's website and reads its title, description and text.
4. Claude scores the lead from 1 to 10 against your ideal customer and explains why.
5. The lead is created or updated in HubSpot with the score and reason.
6. Leads scoring 8 or more are posted to Slack.

## Diagram

```mermaid
flowchart LR
  n0(["Receive new lead"])
  n1["Clean lead fields"]
  n2["Fetch company website"]
  n3["Pull text from website"]
  n4["Score lead with Claude"]
  n5[/"Claude chat model"/]
  n6[/"Parse score"/]
  n7["Upsert contact in HubSpot"]
  n8{"Score 8 or higher?"}
  n9["Post hot-lead alert to Slack"]
  n10["Not a hot lead"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 --> n4
  n4 --> n7
  n7 --> n8
  n8 -->|"yes"| n9
  n8 -->|"no"| n10
  n5 -.->|"model"| n4
  n6 -.->|"parser"| n4
```

## Setup
1. **Credentials in n8n:** Anthropic (Claude chat model); HubSpot Service Key (Upsert contact in HubSpot); Slack API (Post hot-lead alert to Slack).
2. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `IDEAL_CUSTOMER_PROFILE`, `SLACK_CHANNEL`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
3. In HubSpot, create two contact properties first: `lead_score` (number) and `lead_score_reason` (multi-line text).
4. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
5. Test it (below), then publish.

## Test it
Click **Listen for test event** on **Receive new lead**, then:

```bash
curl -X POST "https://YOUR-N8N-HOST/webhook-test/new-lead" \
  -H "Content-Type: application/json" \
  --data @sample-data/lead.json
```

**Expected result**
- HTTP 200 straight away (the work continues in the background).
- **Pull text from website** shows the title "Example Domain" (the sample uses the placeholder site example.com).
- The AI output looks like `sample-data/expected-score.json`. The exact score depends on your `IDEAL_CUSTOMER_PROFILE`.
- A HubSpot contact for `priya@acme-dental.example.com` with `lead_score` set.
- If the score is 8 or more, a Slack message starting "Hot lead".

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- If the website is down or missing, the website steps continue on fail and the lead is scored on the form data alone.
- Website fetch, Claude, HubSpot and Slack retry 3 times, 2 seconds apart.
- Anything that still fails is reported by **05 Global error handler**.

## Other uses
- Change the hot-lead threshold in **Score 8 or higher?**.
- Describe your ideal customer in more detail in `IDEAL_CUSTOMER_PROFILE`.
- Add enrichment from a data provider with another HTTP Request before scoring.
- Create a HubSpot deal for hot leads with a **HubSpot → Deal → Create** node on the true branch.
- Send hot leads by SMS or email instead of (or as well as) Slack.
