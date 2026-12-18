# GoHighLevel bridge

Enriches and scores every new GoHighLevel lead and updates the CRM automatically.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

> **Built-in nodes vs HTTP Request.** All GoHighLevel calls use the documented **GoHighLevel API v2** (`https://services.leadconnectorhq.com`, header `Version: 2021-07-28`) via **HTTP Request**: update contact, add tags, search opportunities, create and update opportunities. n8n's HighLevel node cannot set custom fields by ID or search opportunities by contact.

## What it does
1. A GoHighLevel workflow sends the new contact (or booked appointment) to n8n with a secret header.
2. n8n checks the payload has a contact ID and an email or phone, and replies to GoHighLevel straight away.
3. The company website is found (from the payload or a business email domain) and its text is read.
4. Claude writes a short summary, a 1 to 10 score and up to 3 tags.
5. The score and summary are saved to custom fields, the tags are added, and the opportunity is moved to the right stage (or created).
6. If the score is high, the owner gets a text and the team gets a Slack alert.

## Diagram

```mermaid
flowchart LR
  n0(["GoHighLevel webhook"])
  n1{"Valid payload?"}
  n2["Reply 400 - invalid payload"]
  n3["Reply 200 - accepted"]
  n4["Read contact fields"]
  n5["Fetch company website"]
  n6["Pull text from website"]
  n7["Summarise and score with Claude"]
  n8[/"Claude chat model"/]
  n9[/"Parse score"/]
  n10["Update GHL contact fields"]
  n11["Add tags in GHL"]
  n12["Find existing opportunity"]
  n13{"Opportunity exists?"}
  n14["Move opportunity to stage"]
  n15["Create opportunity"]
  n16{"Hot lead?"}
  n17["Text the owner"]
  n18["Alert team in Slack"]
  n19["Not a hot lead"]
  n0 --> n1
  n1 -->|"yes"| n3
  n1 -->|"no"| n2
  n3 --> n4
  n4 --> n5
  n5 --> n6
  n6 --> n7
  n7 --> n10
  n10 --> n11
  n11 --> n12
  n12 --> n13
  n13 -->|"yes"| n14
  n13 -->|"no"| n15
  n14 --> n16
  n15 --> n16
  n16 -->|"yes"| n17
  n16 -->|"no"| n19
  n17 --> n18
  n8 -.->|"model"| n7
  n9 -.->|"parser"| n7
```

## Setup
1. **Credentials in n8n:** Header Auth (GoHighLevel webhook, Update GHL contact fields, Add tags in GHL, Find existing opportunity, Move opportunity to stage, Create opportunity); Anthropic (Claude chat model); Twilio API (Text the owner); Slack API (Alert team in Slack).
2. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `GHL_HOT_STAGE_ID`, `GHL_LOCATION_ID`, `GHL_NEW_STAGE_ID`, `GHL_PIPELINE_ID`, `GHL_SCORE_FIELD_ID`, `GHL_SUMMARY_FIELD_ID`, `HOT_LEAD_SCORE`, `IDEAL_CUSTOMER_PROFILE`, `OWNER_PHONE`, `SLACK_CHANNEL`, `TWILIO_FROM_NUMBER`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
3. In GoHighLevel, create a **Private Integration** token with contacts and opportunities scopes. In n8n, create a **Header Auth** credential with name `Authorization` and value `Bearer <token>`.
4. Create two contact custom fields (for example "AI lead score" and "AI lead summary") and put their IDs in `GHL_SCORE_FIELD_ID` and `GHL_SUMMARY_FIELD_ID`. Put your pipeline and stage IDs in the `GHL_*` variables.
5. In your GoHighLevel workflow (trigger: Contact Created or Appointment Booked), add a **Custom Webhook** action: POST to this workflow's production URL with a header matching a second **Header Auth** credential ("GHL webhook secret").
6. Payload field names can differ by trigger and account. Compare a real payload with `sample-data/ghl-webhook-contact.json` and adjust **Read contact fields** if needed.
7. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
8. Test it (below), then publish.

## Test it
Click **Listen for test event** on **GoHighLevel webhook**, then send a sample payload with your secret header:

```bash
curl -X POST "https://YOUR-N8N-HOST/webhook-test/ghl-lead" \
  -H "Content-Type: application/json" \
  -H "x-ghl-secret: YOUR_SECRET" \
  --data @sample-data/ghl-webhook-contact.json
```

**Expected result**
- HTTP 200 `{"ok": true}` straight away.
- For a score of 9: the custom fields are updated, tags `ai-scored`, `ai-score-9` and the AI tags are added, an opportunity "Priya Shah - Acme Dental" is created at the hot stage, the owner gets "Hot lead (9/10): Priya Shah from Acme Dental - new contact…", and Slack gets the summary. (Use real contact IDs from your account, or the GoHighLevel calls will return 404.)
- `ghl-webhook-appointment.json` sets the event to "appointment booked"; if the contact already has an opportunity it is moved instead of created.
- `ghl-webhook-invalid.json` returns HTTP 400 `{"ok": false, "error": "contact_id and an email or phone are required"}` and nothing else runs.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Every GoHighLevel, Claude, Twilio and Slack call retries 3 times, 2 seconds apart.
- If the website is missing or down, the lead is still scored on the payload alone.
- Because GoHighLevel already got its 200, failures after that do not make GoHighLevel retry; **05 Global error handler** reports them instead.

## Other uses
- Add the AI summary as a contact note with `POST /contacts/{id}/notes`.
- Assign hot leads to a user with `assignedTo` on the opportunity.
- Send the owner alert through GoHighLevel's own SMS (Conversations API) instead of Twilio.
- Score booked appointments higher by editing the system message.
