# Lead list scraping pipeline

Builds a clean, de-duplicated lead list from a public directory every week.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

> **Public data only.** Only scrape pages that are publicly available without logging in. Read and respect each site's terms of service and `robots.txt`, keep the request rate low (this runs once a week), and follow the data-protection rules that apply to you (for example GDPR) before contacting anyone on the list.

## What it does
1. Every Monday at 7:00, n8n downloads the public directory page.
2. It finds each listing on the page. If there are none, it stops and alerts you, because the page has probably changed.
3. For each listing it pulls out the name, website and category.
4. The data is tidied: extra spaces removed, websites cut down to the homepage, repeats within the page removed.
5. Leads already in your sheet are skipped, and only new ones are added.

## Diagram

```mermaid
flowchart LR
  n0(["Every Monday at 07:00"])
  n1["Fetch directory page"]
  n2["Find listing cards"]
  n3{"Any listings found?"}
  n4["Stop - no listings found"]
  n5["Split listing cards"]
  n6["Extract name, website, category"]
  n7["Clean and de-duplicate"]
  n8["Read existing leads"]
  n9["Keep only new leads"]
  n10["Append new leads to Sheets"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 -->|"yes"| n5
  n3 -->|"no"| n4
  n5 --> n6
  n6 --> n7
  n7 --> n8
  n8 --> n9
  n9 --> n10
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Scraped Leads**: `Name`, `Website`, `Domain`, `Category`, `Source URL`, `Scraped At`
2. **Credentials in n8n:** Google Sheets OAuth2 API (Read existing leads, Append new leads to Sheets).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `DIRECTORY_URL`, `GOOGLE_SHEET_ID`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
5. Test it (below), then publish.

## Test it
The sample page uses fictional businesses on example.com domains. Serve it locally and point the workflow at it:

```bash
cd sample-data && python3 -m http.server 8000
# then set DIRECTORY_URL=http://localhost:8000/directory-page.html (n8n must be able to reach this machine)
```

- Import `sample-data/existing-leads.csv` into the **Scraped Leads** tab, then click **Execute workflow**.

**Expected result**
- 5 listing cards are found. The empty advert is dropped, and "Acme Dental (Downtown)" is merged into "Acme Dental" because they share the domain `acme-dental.example.com`.
- "Riverside Family Dentistry" is already in the sheet, so it is skipped.
- 2 new rows are added: Acme Dental (`https://www.acme-dental.example.com`, tracking parameters removed) and Bright Smile Clinic (`https://bright-smile.example.com`).
- Changing `DIRECTORY_URL` to a page without `.listing` elements stops the run with "No listings were found…" and triggers an error alert.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- The page download and both Sheets steps retry 3 times, 2 seconds apart.
- No listings found is treated as an error, so a changed page layout does not fail silently.
- Anything that fails is reported by **05 Global error handler**.

## Other uses
- Change the CSS selectors in **Find listing cards** and **Extract name, website, category** to match the real directory.
- Follow pagination by looping over page numbers before **Fetch directory page**, with a delay between requests.
- Score the new leads by sending them to **04 Lead scoring and CRM sync**.
- Add more fields (phone, address) if the directory shows them publicly.
