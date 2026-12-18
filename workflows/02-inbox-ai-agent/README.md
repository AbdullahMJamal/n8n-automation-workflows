# Inbox AI agent

Sorts every new email and has a reply draft waiting for you.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. Every minute, n8n checks Gmail for new unread emails that you did not send.
2. An AI agent reads each one and labels it **lead**, **support** or **spam**, and picks out the sender's name and company.
3. The agent remembers earlier emails from the same sender, so replies stay consistent.
4. Spam is ignored.
5. For everything else, a reply is saved as a **Gmail draft** in the same thread for you to review and send.
6. The sender is created or updated as a contact in HubSpot.

## Diagram

```mermaid
flowchart LR
  n0(["New email in inbox"])
  n1["Pick email fields"]
  n2["Classify and draft reply"]
  n3[/"OpenAI chat model"/]
  n4[/"Remember this sender"/]
  n5[/"Parse classification"/]
  n6{"Is it spam?"}
  n7["Ignore spam"]
  n8["Save reply as Gmail draft"]
  n9["Create or update HubSpot contact"]
  n0 --> n1
  n1 --> n2
  n2 --> n6
  n6 -->|"yes"| n7
  n6 -->|"no"| n8
  n8 --> n9
  n3 -.->|"model"| n2
  n4 -.->|"memory"| n2
  n5 -.->|"parser"| n2
```

## Setup
1. **Credentials in n8n:** Gmail OAuth2 API (New email in inbox, Save reply as Gmail draft); OpenAI (OpenAI chat model); HubSpot Service Key (Create or update HubSpot contact).
2. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
3. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
4. Test it (below), then publish.

## Test it
Publish the workflow (or click **Execute workflow**), then send an email like `sample-data/inbound-email.json` to the connected inbox from a different account.

**Expected result**
- The agent output looks like `sample-data/expected-agent-output.json`: `category: "lead"`, first name Taylor, company Morgan Design Studio. Wording varies.
- A draft reply appears in the same Gmail thread. Nothing is sent.
- HubSpot has a contact for the sender with first name, last name and company filled in.
- An obvious spam email produces no draft and no HubSpot change.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- The AI agent, Gmail draft and HubSpot steps each retry 3 times, 2 seconds apart.
- If the AI returns JSON that does not match the schema, the parser fails the run instead of saving a bad draft.
- Any failure is reported by **05 Global error handler**. The email stays unread in Gmail, so nothing is lost.

## Other uses
- Add more categories (for example **billing**) to the schema in **Parse classification** and the system message.
- Apply Gmail labels per category with a **Gmail → Add Labels** node after **Is it spam?**.
- Simple Memory lives in n8n's memory and resets on restart. For long-term memory, swap it for **Postgres Chat Memory** or **Redis Chat Memory** with the same session key.
- Skip HubSpot for support emails by changing **Is it spam?** to a **Switch** on `category`.
- Use Claude instead: swap the **OpenAI chat model** sub-node for an **Anthropic Chat Model**.
