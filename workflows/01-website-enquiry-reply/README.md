# Website enquiry instant reply

Replies to every website enquiry in under a minute.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. Your website form sends the enquiry to n8n.
2. n8n checks the name, email and message are there and the email looks real. If not, the form is told what is missing.
3. Claude writes a short, friendly reply that answers what the person actually asked.
4. The reply is emailed to them from your Gmail.
5. The enquiry and the reply are saved as a new row in Google Sheets.
6. Your team gets a Slack message, and the form is told it worked.

## Diagram

```mermaid
flowchart LR
  n0(["Receive website enquiry"])
  n1{"Required fields present?"}
  n2["Reply 400 - missing fields"]
  n3["Clean enquiry fields"]
  n4["Draft reply with Claude"]
  n5[/"Claude chat model"/]
  n6["Send reply email"]
  n7["Log enquiry in Google Sheets"]
  n8["Alert team in Slack"]
  n9["Reply 200 - enquiry received"]
  n0 --> n1
  n1 -->|"yes"| n3
  n1 -->|"no"| n2
  n3 --> n4
  n4 --> n6
  n6 --> n7
  n7 --> n8
  n8 --> n9
  n5 -.->|"model"| n4
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Enquiries**: `Received At`, `Name`, `Email`, `Phone`, `Message`, `AI Reply`, `Status`
2. **Credentials in n8n:** Anthropic (Claude chat model); Gmail OAuth2 API (Send reply email); Google Sheets OAuth2 API (Log enquiry in Google Sheets); Slack API (Alert team in Slack).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `GOOGLE_SHEET_ID`, `SLACK_CHANNEL`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
5. Test it (below), then publish.

## Test it
Use the test URL shown on the **Receive website enquiry** node and click **Listen for test event** first. To actually receive the email, change `email` in the sample to an inbox you can read (example.com does not receive mail).

```bash
curl -X POST "https://YOUR-N8N-HOST/webhook-test/website-enquiry" \
  -H "Content-Type: application/json" \
  --data @sample-data/enquiry.json
```

**Expected result**
- HTTP 200 with `{"ok": true, "message": "Thanks! We have emailed you a reply."}`.
- A reply email of under 120 words addressed to Jamie that mentions whitening for sensitive teeth.
- A new row in the **Enquiries** tab with status `replied`.
- A Slack message starting "New website enquiry from Jamie Rivera".
- Sending `sample-data/enquiry-invalid.json` instead returns HTTP 400 and nothing is emailed or logged.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Missing or invalid fields: the form gets a 400 reply and the workflow stops cleanly.
- Claude, Gmail, Sheets and Slack each retry 3 times, 2 seconds apart.
- If a step still fails, the form gets an error response and **05 Global error handler** posts the failed step and error to Slack and email.

## Other uses
- Change the tone or length of the reply in the **Draft reply with Claude** system message.
- Use OpenAI instead: swap the **Claude chat model** sub-node for an **OpenAI Chat Model**.
- Answer the form faster by moving **Reply 200** to straight after **Clean enquiry fields** (the rest still runs).
- Add a hidden "honeypot" form field and check it in **Required fields present?** to block bots.
- CC a team inbox with the Gmail node's **CC** option.
