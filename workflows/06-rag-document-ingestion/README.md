# RAG document ingestion

Makes every document you drop into Drive searchable by AI.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. You add a file to a Google Drive folder.
2. n8n downloads it. Google Docs are converted to PDF so they keep page numbers.
3. The file is read and split into overlapping chunks of about 1,000 characters.
4. Each chunk is turned into an embedding (a numeric fingerprint of its meaning) with OpenAI.
5. Chunks are stored in Supabase with the file name, file ID, link and page number.

## Diagram

```mermaid
flowchart LR
  n0(["New file in knowledge folder"])
  n1["Download file"]
  n2["Insert chunks into Supabase"]
  n3[/"OpenAI embeddings"/]
  n4[/"Load file with metadata"/]
  n5[/"Split into chunks"/]
  n0 --> n1
  n1 --> n2
  n3 -.->|"embeddings"| n2
  n4 -.->|"documents"| n2
  n5 -.->|"splitter"| n4
```

## Setup
1. **Credentials in n8n:** Google Drive OAuth2 API (New file in knowledge folder, Download file); Supabase API (Insert chunks into Supabase); OpenAI (OpenAI embeddings).
2. **Environment variables** (see [`.env.example`](../../.env.example)): `RAG_DRIVE_FOLDER_ID`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
3. In the Supabase SQL editor, run [`setup.sql`](setup.sql) once. It enables pgvector and creates the `documents` table and the `match_documents` search function used by this workflow and workflow 07.
4. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
5. Test it (below), then publish.

## Test it
Publish the workflow (or use **Execute workflow** and **Fetch Test Event**), then upload `sample-data/acme-dental-faq.pdf` (2 pages) to the watched folder.

**Expected result**
- New rows in the Supabase `documents` table, each with `content`, an `embedding`, and `metadata` containing `"file_name": "acme-dental-faq.pdf"`.
- Chunks from the first page have `loc.pageNumber` 1 and chunks about cancellations and whitening have `loc.pageNumber` 2.
- Check with: `select metadata->>'file_name', metadata->'loc'->>'pageNumber', left(content, 60) from documents;`

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Download and the Supabase insert retry 3 times, 2 seconds apart (the embedding call runs inside the insert).
- Any failure is reported by **05 Global error handler** with the file and the failed step.

## Other uses
- Re-index edited files: add a second trigger on **File Updated** and delete old chunks first with `delete from documents where metadata->>'file_id' = '…'`.
- Change chunk size and overlap in **Split into chunks** (smaller chunks give more precise citations).
- Use a different embedding model: change it in both workflows 06 and 07 and match the `vector(1536)` size in `setup.sql`.
- Add more metadata (department, document date) in **Load file with metadata** to filter searches later.
