# Voice receptionist tools backend

Lets an AI voice receptionist check the diary, book, text and log calls.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. During a call, the voice assistant decides to use a tool (for example "check availability").
2. Vapi sends the tool call to n8n with a secret header, which n8n checks.
3. Each tool call is sent down the right path by its name.
4. **check_availability** looks at Google Calendar, **book_appointment** creates the event, **send_confirmation** texts the caller with Twilio and **log_call** adds a row to Google Sheets.
5. Every result is collected and returned to Vapi in one reply, so the assistant can tell the caller what happened.
6. If a step fails, the assistant gets a polite error message to say instead of silence.

## Diagram

```mermaid
flowchart LR
  n0(["Receive Vapi tool call"])
  n1{"Is it a tool call?"}
  n2["Reply 200 - nothing to do"]
  n3["Split tool calls"]
  n4["Read tool name and arguments"]
  n5{"Route by tool name"}
  n6["Check calendar availability"]
  n7["Answer availability"]
  n8["Book appointment in calendar"]
  n9["Answer booking"]
  n10["Send confirmation SMS"]
  n11["Answer SMS sent"]
  n12["Log call in Google Sheets"]
  n13["Answer call logged"]
  n14["Answer unknown tool"]
  n15["Collect all tool results"]
  n16["Reply to Vapi with results"]
  n0 --> n1
  n1 -->|"yes"| n3
  n1 -->|"no"| n2
  n3 --> n4
  n4 --> n5
  n5 -->|"check_availability"| n6
  n5 -->|"book_appointment"| n8
  n5 -->|"send_confirmation"| n10
  n5 -->|"log_call"| n12
  n5 -->|"unknown tool"| n14
  n6 --> n7
  n6 -->|"error"| n7
  n7 --> n15
  n8 --> n9
  n8 -->|"error"| n9
  n9 --> n15
  n10 --> n11
  n10 -->|"error"| n11
  n11 --> n15
  n12 --> n13
  n12 -->|"error"| n13
  n13 --> n15
  n14 --> n15
  n15 --> n16
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Call Log**: `Logged At`, `Vapi Call ID`, `Caller Name`, `Phone`, `Reason`, `Outcome`, `Summary`
2. **Credentials in n8n:** Header Auth (Receive Vapi tool call); Google Calendar OAuth2 API (Check calendar availability, Book appointment in calendar); Twilio API (Send confirmation SMS); Google Sheets OAuth2 API (Log call in Google Sheets).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `GOOGLE_CALENDAR_ID`, `GOOGLE_SHEET_ID`, `TWILIO_FROM_NUMBER`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. Create a **Header Auth** credential in n8n (for example name `x-vapi-secret`, value a long random string) and configure your Vapi tools to send the same header.
5. Create the four function tools in Vapi using `sample-data/vapi-tool-definitions.json`, with this workflow's production URL as the server URL.
6. Ask the assistant to send times as ISO 8601 with a timezone offset, e.g. `2026-12-21T10:00:00-05:00`.
7. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
8. Test it (below), then publish.

## Test it
Click **Listen for test event** on **Receive Vapi tool call**, then send a sample tool call with your secret header:

```bash
curl -X POST "https://YOUR-N8N-HOST/webhook-test/vapi-tools" \
  -H "Content-Type: application/json" \
  -H "x-vapi-secret: YOUR_SECRET" \
  --data @sample-data/vapi-tool-calls.json
```

**Expected result**
- HTTP 200 with `{"results":[{"toolCallId":"call_check_1","result":"Yes, that time is free."}]}`, or "Sorry, that time is already booked…" if your calendar is busy then.
- `sample-data/vapi-book-and-log.json` creates a calendar event "Appointment: Sam Lee", adds a **Call Log** row, and returns two results, `call_book_1` and `call_log_1`.
- A tool call with an unknown name returns `{"toolCallId": "…", "error": "Unknown tool: …"}`.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Calendar, Twilio and Sheets steps retry 3 times, 2 seconds apart.
- If one still fails, its error output becomes an `error` string for that tool call (for example "Sorry, I could not book that appointment. A team member will call you back."). Vapi still gets HTTP 200, as its docs require, and the assistant can say the message out loud.
- Wrong or missing secret header: n8n rejects the request before anything runs.

## Other uses
- Add a tool: add a rule to **Route by tool name**, an action node and an answer node, and give **Collect all tool results** one more input.
- Use a fixed appointment length by computing `end` from `start` instead of asking the assistant for both.
- Write bookings to your practice-management system with an HTTP Request node instead of Google Calendar.
- Send confirmations by WhatsApp with the Twilio node's **To WhatsApp** option.
