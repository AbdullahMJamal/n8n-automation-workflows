# Missed-call text-back

Texts back every missed caller within seconds.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. A call to your Twilio number is not answered (no answer, busy, failed or cancelled).
2. Twilio tells n8n the result of the call.
3. n8n replies to Twilio right away so the caller hears a short message.
4. The caller gets a text: "Sorry we missed your call! How can we help?"
5. The missed call is added to Google Sheets and the team is alerted in Slack.

## Diagram

```mermaid
flowchart LR
  n0(["Twilio call status webhook"])
  n1{"Was the call missed?"}
  n2["Reply to Twilio - call answered"]
  n3["Reply to Twilio - missed"]
  n4["Text the caller back"]
  n5["Log missed call in Sheets"]
  n6["Alert team in Slack"]
  n0 --> n1
  n1 -->|"yes"| n3
  n1 -->|"no"| n2
  n3 --> n4
  n4 --> n5
  n5 --> n6
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Missed Calls**: `Time`, `Caller`, `Called Number`, `Call Status`, `Call SID`, `Text Sent`
2. **Credentials in n8n:** Twilio API (Text the caller back); Google Sheets OAuth2 API (Log missed call in Sheets); Slack API (Alert team in Slack).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `GOOGLE_SHEET_ID`, `SLACK_CHANNEL`, `TWILIO_FROM_NUMBER`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. In Twilio, forward calls with a `<Dial>` whose **action** URL is this workflow's production URL, for example `<Dial action="https://YOUR-N8N-HOST/webhook/missed-call" timeout="20">your staff number</Dial>`. Twilio then posts `DialCallStatus` when the dial ends.
5. Check your SMS sender registration rules (for example A2P 10DLC in the US) before texting customers.
6. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
7. Test it (below), then publish.

## Test it
Click **Listen for test event** on **Twilio call status webhook**. The sample uses fictional 555-01xx numbers; put your own mobile in `From` to receive the text.

```bash
curl -X POST "https://YOUR-N8N-HOST/webhook-test/missed-call" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data @sample-data/twilio-no-answer.txt
```

**Expected result**
- Response: `<Response><Say>Sorry we missed your call. We are sending you a text message now.</Say></Response>` (Content-Type `text/xml`).
- An SMS to the `From` number, a new **Missed Calls** row, and a Slack alert.
- `sample-data/twilio-answered.txt` returns `<Response></Response>` and nothing else happens.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Twilio always gets a TwiML answer before any slow step runs.
- SMS, Sheets and Slack retry 3 times, 2 seconds apart.
- Anything that still fails is reported by **05 Global error handler**.

## Other uses
- Change the text message wording in **Text the caller back**.
- Only text during opening hours: add an IF on `$now.hour` before the SMS.
- Protect the webhook: turn on Basic Auth on the trigger and put the user and password in the Twilio URL, or validate Twilio's `X-Twilio-Signature` header.
- Create a HubSpot contact or task for each missed call.
