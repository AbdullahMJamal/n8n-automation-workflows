# Document Data Extractor

Drop a document into a Google Drive folder. About a minute later, its details appear as a checked row in a Google Sheet.

![Workflow](workflow.png)

## Status
Ready to import

## What it does
1. Watches an **Invoice Inbox** folder in Google Drive.
2. Reads the file with LlamaParse.
3. Extracts fields (vendor, invoice number, dates, tax, total, line items) with an OpenAI model.
4. Checks the result before saving:
   - **Maths:** subtotal + tax must equal the total.
   - **Duplicates:** the same vendor and invoice number is skipped.
   - **Confidence:** below 0.8 goes to review.
5. Writes a row to the Sheet, moves the file to **Processed**, **Needs Review** or **Duplicates**, and sends a Discord alert when something needs attention.

## Diagram

```mermaid
flowchart LR
  n0(["Google Drive Trigger"])
  n1["Config"]
  n2["Loop Over Items"]
  n3["Download File"]
  n4["Upload to LlamaParse"]
  n5["Init Poll State"]
  n6["Wait 10s"]
  n7["Check Job Status"]
  n8["Track Attempt"]
  n9{"Route by Status"}
  n10["Discord: Parse Failed"]
  n11["Get Parsed Markdown"]
  n12["Information Extractor"]
  n13[/"OpenAI Chat Model"/]
  n14["Normalize Record"]
  n15["Lookup Existing Rows"]
  n16["Check Duplicate"]
  n17{"Is Duplicate?"}
  n18["Skip Duplicate"]
  n19["Move to Duplicates"]
  n20{"Confidence Check"}
  n21["Append Row (Approved)"]
  n22["Append Row (Needs Review)"]
  n23["Move to Processed"]
  n24["Move to Needs Review"]
  n25["Discord: Processed"]
  n26["Discord: Needs Review"]
  n0 --> n1
  n1 --> n2
  n2 -->|"loop"| n3
  n3 --> n4
  n4 --> n5
  n5 --> n6
  n6 --> n7
  n7 --> n8
  n8 --> n9
  n9 -->|"Success"| n11
  n9 -->|"Keep Polling"| n6
  n9 -->|"Failed or Timed Out"| n10
  n10 --> n2
  n11 --> n12
  n13 -.->|"model"| n12
  n12 --> n14
  n14 --> n15
  n15 --> n16
  n16 --> n17
  n17 -->|"yes"| n18
  n17 -->|"no"| n20
  n18 --> n19
  n19 --> n2
  n20 -->|"Approved"| n21
  n20 -->|"Needs Review"| n22
  n21 --> n23
  n23 --> n25
  n25 --> n2
  n22 --> n24
  n24 --> n26
  n26 --> n2
```

## Setup
1. **Google Sheet** with a tab named `Invoices` and these headers in row 1:
   `timestamp, review_status, source_file, file_link, document_type, vendor_name, invoice_number, invoice_date, due_date, currency, subtotal, tax, total_amount, line_item_count, line_items, confidence_score, totals_check, dedup_key, file_id`
2. **Four Drive folders:** Invoice Inbox, Invoice Processed, Invoice Needs Review, Invoice Duplicates.
3. **Credentials in n8n:** Google (Drive and Sheets), LlamaParse (Header Auth `Bearer <key>`), OpenAI, Discord webhook.
4. Import `workflow.json`, then pick your folders, Sheet and credentials in each node. Set `sheet_url` in the **Config** node.
5. Publish.

## Test it
- `sample-invoice-clean.pdf` goes to Processed and adds a row.
- `sample-invoice-review.pdf` has a wrong total, so it goes to Needs Review.
- Drop the clean one in again: it is skipped as a duplicate.

## If something fails
- The three LlamaParse calls retry 3 times, 2 seconds apart. If parsing still fails, a Discord alert is sent.
- Any other failure (Drive, Sheets, OpenAI) is reported by **05 Global error handler** with the failed step and a link to the run.

## Other document types
Edit the fields in the **Information Extractor** node to extract whatever you need.

*The sample invoices are fictional.*
