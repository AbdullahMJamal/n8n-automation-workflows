# RAG chat with citations

Answers questions from your own documents, with sources.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. Someone asks a question in the chat window (or your website sends it to the chat URL).
2. The AI agent searches your documents for the most relevant passages.
3. It answers only from those passages and adds the file name and page after each fact.
4. If nothing relevant is found, it says it does not know instead of guessing.
5. The last few messages are remembered, so follow-up questions work.

## Diagram

```mermaid
flowchart LR
  n0(["When chat message received"])
  n1["Answer from documents"]
  n2[/"OpenAI chat model"/]
  n3[/"Chat memory"/]
  n4["Search company documents"]
  n5[/"OpenAI embeddings"/]
  n0 --> n1
  n2 -.->|"model"| n1
  n3 -.->|"memory"| n1
  n4 -.->|"tool"| n1
  n5 -.->|"embeddings"| n4
```

## Setup
1. **Credentials in n8n:** OpenAI (OpenAI chat model, OpenAI embeddings); Supabase API (Search company documents).
2. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
3. Run **06 RAG document ingestion** first so the `documents` table has content.
4. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
5. Test it (below), then publish.

## Test it
Click **Open chat** in the editor, or publish the workflow and open the chat URL shown on the trigger. To call it like a webhook:

```bash
curl -X POST "https://YOUR-N8N-HOST/webhook/YOUR-CHAT-WEBHOOK-ID/chat" \
  -H "Content-Type: application/json" \
  --data @sample-data/chat-request.json
```

**Expected result**
- With `acme-dental-faq.pdf` ingested, the answer says whitening is available with a lower-strength gel and a desensitising treatment, and that cancellations need 24 hours' notice, citing `[acme-dental-faq.pdf, page 2]`.
- `sample-data/chat-request-unknown.json` ("Do you have free parking?") returns: "I don't know. I couldn't find that in our documents."
- The webhook call returns JSON with an `output` field containing the answer.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- The agent retries 3 times, 2 seconds apart, if the model or search call fails.
- If it still fails, the person sees an error message in the chat, and **05 Global error handler** alerts the team.

## Other uses
- Protect the chat with a password: set the trigger's **Authentication** to **Basic Auth**.
- Restrict which websites can embed it with the trigger's **Allowed Origins (CORS)** option.
- Change the "I don't know" wording or answer style in the agent's system message.
- Return more or fewer passages with **Limit** on **Search company documents**.
- Use Claude instead: swap the **OpenAI chat model** sub-node for an **Anthropic Chat Model** (keep the OpenAI embeddings).
