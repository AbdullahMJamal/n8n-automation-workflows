# Appointment reminders and no-show reducer

Reminds every customer before their appointment and lets them confirm by text.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. Every hour, n8n reads the next 25 hours of appointments from Google Calendar.
2. It checks the reminder log in Google Sheets and works out which reminders are due: 24 hours before (SMS and email) and 2 hours before (SMS, only if not confirmed).
3. The reminder is written to the log first, then sent, so it can never go out twice.
4. When a customer replies **C**, the appointment is marked confirmed and they get a thank-you text.
5. When they reply **R**, it is marked for rescheduling, they get your booking link, and the front desk is alerted in Slack.
6. At 17:00 every day, tomorrow's unconfirmed appointments are posted to Slack.

## Diagram

```mermaid
flowchart LR
  n0(["Every hour"])
  n1["Get upcoming appointments"]
  n2["Read reminder log"]
  n3["Pick reminders that are due"]
  n4["Record reminder before sending"]
  n5{"24-hour or 2-hour?"}
  n6["Send 24-hour SMS"]
  n7{"Has an email?"}
  n8["Send 24-hour email"]
  n9["Send 2-hour SMS"]
  n10(["Customer replied by SMS"])
  n11["Read the reply"]
  n12["Find their appointments"]
  n13["Pick the next appointment"]
  n14{"What did they reply?"}
  n15["Mark confirmed"]
  n16["Reply - confirmed"]
  n17["Mark needs rescheduling"]
  n18["Alert front desk in Slack"]
  n19["Reply with booking link"]
  n20["Reply - how to answer"]
  n21(["Every day at 17:00"])
  n22["Read reminder log for summary"]
  n23["Tomorrow's unconfirmed"]
  n24["Bundle the list"]
  n25["Post unconfirmed list to Slack"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 --> n4
  n4 --> n5
  n5 -->|"yes"| n6
  n5 -->|"no"| n9
  n6 --> n7
  n7 -->|"yes"| n8
  n10 --> n11
  n11 --> n12
  n12 --> n13
  n13 --> n14
  n14 -->|"Confirm"| n15
  n14 -->|"Reschedule"| n17
  n14 -->|"Other"| n20
  n15 --> n16
  n17 --> n18
  n18 --> n19
  n21 --> n22
  n22 --> n23
  n23 --> n24
  n24 --> n25
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Reminders**: `Event ID`, `Customer Name`, `Phone`, `Email`, `Start`, `Reminder 24h Sent At`, `Reminder 2h Sent At`, `Status`, `Reply`, `Replied At`
2. **Credentials in n8n:** Google Calendar OAuth2 API (Get upcoming appointments); Google Sheets OAuth2 API (Read reminder log, Record reminder before sending, Find their appointments, Mark confirmed, Mark needs rescheduling, Read reminder log for summary); Twilio API (Send 24-hour SMS, Send 2-hour SMS); Gmail OAuth2 API (Send 24-hour email); Slack API (Alert front desk in Slack, Post unconfirmed list to Slack).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BOOKING_URL`, `BUSINESS_NAME`, `GOOGLE_CALENDAR_ID`, `GOOGLE_SHEET_ID`, `SLACK_CHANNEL`, `TWILIO_FROM_NUMBER`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. Put these lines in each Google Calendar appointment description: `Name: …`, `Phone: +1…` (E.164 format, so replies can be matched), and optionally `Email: …`. See `sample-data/calendar-event.json`.
5. In Twilio, set your number's **A message comes in** webhook to this workflow's production URL for **Customer replied by SMS** (HTTP POST).
6. Make sure customers have agreed to receive SMS reminders and check your SMS sender registration rules (for example A2P 10DLC in the US).
7. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
8. Test it (below), then publish.

## Test it
Create a calendar event about 20 hours from now with the description lines above (use your own mobile), then click **Execute workflow** on the hourly branch. For replies, click **Listen for test event** on **Customer replied by SMS** and send:

```bash
curl -X POST "https://YOUR-N8N-HOST/webhook-test/appointment-reply" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  --data @sample-data/twilio-reply-confirm.txt
```

**Expected result**
- An event 20 hours away gets the 24-hour SMS and email, and its **Reminders** row gets a `Reminder 24h Sent At` time. Running again in the same hour sends nothing.
- An event under 2 hours away that is not confirmed gets the 2-hour SMS. Confirmed events, events already reminded and events without a phone number are skipped.
- Reply `C` → TwiML `<Response><Message>Thanks, your appointment is confirmed. See you then!</Message></Response>` and Status `confirmed` on the next upcoming appointment (not past ones).
- Reply `R` (`twilio-reply-reschedule.txt`) → Status `reschedule`, a Slack "Reschedule request" message and a text with your booking link.
- At 17:00, Slack lists tomorrow's appointments that are not confirmed.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Calendar, Sheets, Twilio, Gmail and Slack steps retry 3 times, 2 seconds apart.
- Reminders are logged before sending (at most once). If a send still fails, the reminder is not retried automatically, and **05 Global error handler** tells you so you can follow up by phone.
- Twilio always gets a TwiML reply, so customers get an answer to C or R.

## Other uses
- Change the timing (for example 48 hours and 3 hours) in **Pick reminders that are due**.
- Read appointments from Google Sheets or your booking system instead of Google Calendar.
- Validate Twilio's `X-Twilio-Signature` header on the reply webhook for extra security.
- Add a "Y/N" reply for waiting-list offers.
