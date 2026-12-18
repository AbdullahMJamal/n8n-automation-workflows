# Letting Agent Enquiry Handler

Replies to every lettings enquiry within a minute, logs it and alerts the team to the important ones.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. Watches Gmail for website enquiries (emails with the `website-enquiries` label).
2. Reads each one and picks out the name, email, phone, postcode and type: landlord, tenant, viewing or repair. Urgent repair words are flagged.
3. Sends a polite auto-reply. Outside office hours it says when the office reopens; urgent repairs get safety wording.
4. Never replies to property-portal emails, out-of-office or no-reply mail, or when it cannot find the enquirer's own email address.
5. Logs every enquiry as one row in Google Sheets with a reply-by time.
6. Emails the team straight away about landlord leads and urgent repairs.
7. Every weekday at 08:00 the team gets a list of enquiries still marked New, and every Monday at 08:15 a weekly report.

## Diagram

```mermaid
flowchart LR
  n0(["Gmail Trigger"])
  n1(["Morning Summary Schedule"])
  n2["Test with Sample Enquiry"]
  n3(["Run Test"])
  n4["Config"]
  n5{"Is Enquiry Email?"}
  n6["Parse Enquiry"]
  n7{"Not Automated Mail?"}
  n8["Ignore"]
  n9{"Safe To Reply?"}
  n10["Send Auto-Reply"]
  n11["Log Enquiry"]
  n12["Read Open Enquiries"]
  n13["Build Summary"]
  n14{"Anything Waiting?"}
  n15["Send Morning Summary"]
  n16{"Alert Team?"}
  n17["Alert Team Now"]
  n18(["Weekly Report Schedule"])
  n19["Mark Weekly Run"]
  n20{"Weekly Run?"}
  n21["Read All Enquiries"]
  n22["Build Weekly Report"]
  n23["Send Weekly Report"]
  n3 --> n2
  n2 --> n4
  n0 --> n4
  n1 --> n4
  n18 --> n19
  n19 --> n4
  n4 --> n5
  n5 -->|"yes"| n6
  n5 -->|"no"| n20
  n20 -->|"yes"| n21
  n20 -->|"no"| n12
  n21 --> n22
  n22 --> n23
  n11 --> n16
  n16 -->|"yes"| n17
  n6 --> n7
  n7 -->|"yes"| n9
  n7 -->|"no"| n8
  n9 -->|"yes"| n10
  n9 -->|"no"| n11
  n10 --> n11
  n12 --> n13
  n13 --> n14
  n14 -->|"yes"| n15
```

## Setup
1. In Gmail, make a label `website-enquiries` and a filter that applies it to the emails your website form sends you.
2. Make a Google Sheet with a tab named `Enquiries` and the headers in `sample-data/enquiries-sheet-headers.csv` in row 1.
3. **Credentials in n8n:** Gmail and Google Sheets. Replace `YOUR_SHEET_ID` in the three Google Sheets nodes (Log Enquiry, Read Open Enquiries, Read All Enquiries).
4. Edit the **Config** node: agency name, phone, office hours and days, your own domains, who gets alerts, and the reply wording.
5. Import `workflow.json`. Its error workflow is **05 Global error handler**. If you use this workflow on its own, import `error-alert-workflow.json` too, put the alert emails in its **Alert Settings** node and pick it as the error workflow instead.
6. Click **Run Test** to push the sample enquiry through, check the row and the reply, then publish.

## Test it
- Click **Run Test**: the sample landlord enquiry from Priya Shah (07700 900123, M20 4AB) is parsed as **Landlord**, gets an auto-reply to `priya.shah@example.com`, is logged, and the team gets "New landlord lead: Priya Shah (M20 4AB)".
- Then send the six test emails in `sample-data/test-enquiries.txt` (landlord lead, urgent repair, viewing, tenant, out-of-office, after hours) to the inbox. Each one lists what should happen.
- Run **Morning Summary Schedule** and **Weekly Report Schedule** by hand to check the summary and weekly report emails.

Sample files are in [`sample-data/`](sample-data/). The sample enquiries are fictional.

## If something fails
- Gmail and Google Sheets steps retry 3 times, 2 seconds apart. The auto-reply and team alert continue on fail, so one email problem never stops the enquiry being logged.
- Anything that still fails (expired Google login, renamed sheet tab, Gmail limit) is reported by **05 Global error handler**, or by `error-alert-workflow.json` if you use that instead.

## Other uses
- Change the enquiry types and urgent words in **Parse Enquiry**.
- Send the alerts to Slack or WhatsApp instead of email.
- Use the same pattern for any business with a contact form: clinics, trades, estate agents.
