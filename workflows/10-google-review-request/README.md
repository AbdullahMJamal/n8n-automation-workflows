# Google review request

Asks every happy customer for a Google review, with one polite reminder.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. Every morning at 10:00, n8n reads your appointments from Google Sheets.
2. It picks completed appointments that have not been asked yet, and people asked 3 or more days ago who have not clicked or had a reminder.
3. Each person gets a short message with a personal review link, by SMS if there is a phone number, otherwise by email.
4. The sheet is updated with when the request or reminder was sent.
5. When someone taps the link, the sheet is marked **Review Clicked = yes** and they go straight to your Google review page.

## Diagram

```mermaid
flowchart LR
  n0(["Every day at 10:00"])
  n1["Read appointments"]
  n2["Pick requests and reminders"]
  n3["Build review message"]
  n4{"SMS or email?"}
  n5["Send review request SMS"]
  n6["Send review request email"]
  n7["Mark request as sent"]
  n8(["Customer clicked review link"])
  n9["Mark review link clicked"]
  n10["Redirect to Google review page"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 --> n4
  n4 -->|"yes"| n5
  n4 -->|"no"| n6
  n5 --> n7
  n6 --> n7
  n8 --> n9
  n9 --> n10
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Appointments**: `Appointment ID`, `Customer Name`, `Phone`, `Email`, `Appointment Date`, `Status`, `Review Request Sent At`, `Reminder Sent At`, `Review Channel`, `Review Clicked`, `Clicked At`
2. **Credentials in n8n:** Google Sheets OAuth2 API (Read appointments, Mark request as sent, Mark review link clicked); Twilio API (Send review request SMS); Gmail OAuth2 API (Send review request email).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `GOOGLE_REVIEW_URL`, `GOOGLE_SHEET_ID`, `REVIEW_CLICK_BASE_URL`, `TWILIO_FROM_NUMBER`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
5. Test it (below), then publish.

## Test it
Import `sample-data/appointments.csv` into the **Appointments** tab (**File → Import → Replace current sheet**). The sample dates are from December 2026; the reminder for Jordan is due once 3 days have passed since 2026-12-11. Then click **Execute workflow**.

**Expected result**
- Sam Lee (A-1001) gets a first request by SMS.
- Alex Kim (A-1002) gets a first request by email (no phone number).
- Jordan Park (A-1003) gets a reminder by SMS.
- Casey Diaz (already clicked) and Robin Ito (status `booked`) get nothing.
- The three rows are stamped with the send time.
- Opening `REVIEW_CLICK_BASE_URL/review-click?id=A-1001` marks A-1001 as clicked and redirects to your review page.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Sheets, Twilio and Gmail steps retry 3 times, 2 seconds apart.
- Rows are stamped only after the message is sent, so a failed send is tried again the next day.
- If the sheet update fails when someone clicks, they are still redirected to Google.

## Other uses
- Change the reminder delay (3 days) in **Pick requests and reminders**.
- Change the wording in **Build review message**.
- Read appointments from your booking system with an HTTP Request node instead of Google Sheets.
- Only ask customers who rated you highly, using a rating column in the sheet.
- Make sure you have consent to text customers and include opt-out wording where required.
