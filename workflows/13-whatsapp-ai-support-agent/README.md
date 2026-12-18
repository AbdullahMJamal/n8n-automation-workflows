# WhatsApp AI support agent

Answers WhatsApp questions from your FAQ and hands tricky ones to a person.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

> **WhatsApp 24-hour rule.** WhatsApp only lets a business send free-form messages within 24 hours of the customer's last message. This workflow always replies inside that window. If a team member replies later than 24 hours after the customer's last message, they must use a message template approved by Meta.

## What it does
1. A customer sends a WhatsApp message to your business number.
2. Delivery and read receipts are ignored. Voice notes and photos get a polite "please type your question" reply.
3. Your FAQ is loaded from Google Sheets and given to the AI agent, which also remembers earlier messages from the same phone number.
4. The agent writes a short answer, or decides a person should take over.
5. For a handover, the team gets the conversation in Slack and the customer is told a team member will reply shortly.
6. Every message and reply is logged in Google Sheets.

## Diagram

```mermaid
flowchart LR
  n0(["Incoming WhatsApp message"])
  n1{"Is it a customer message?"}
  n2["Ignore delivery updates"]
  n3["Read message details"]
  n4{"Is it a text message?"}
  n5["Ask for a text message"]
  n6["Load FAQ from Google Sheets"]
  n7["Combine FAQ"]
  n8["Answer with AI agent"]
  n9[/"OpenAI chat model"/]
  n10[/"Remember this customer"/]
  n11[/"Parse reply and handoff"/]
  n12{"Needs a person?"}
  n13["Find earlier messages"]
  n14["Bundle the conversation"]
  n15["Alert team in Slack (handoff)"]
  n16["Tell customer a person will reply"]
  n17["Send AI reply"]
  n18["Log conversation in Sheets"]
  n0 --> n1
  n1 -->|"yes"| n3
  n1 -->|"no"| n2
  n3 --> n4
  n4 -->|"yes"| n6
  n4 -->|"no"| n5
  n6 --> n7
  n7 --> n8
  n8 --> n12
  n12 -->|"yes"| n13
  n12 -->|"no"| n17
  n13 --> n14
  n14 --> n15
  n15 --> n16
  n16 --> n18
  n17 --> n18
  n5 --> n18
  n9 -.->|"model"| n8
  n10 -.->|"memory"| n8
  n11 -.->|"parser"| n8
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **FAQ**: `Question`, `Answer`
   - **Conversations**: `Time`, `Phone`, `Name`, `Message Type`, `Customer Message`, `Reply`, `Handoff`, `Handoff Reason`
2. **Credentials in n8n:** WhatsApp OAuth API (Incoming WhatsApp message); WhatsApp API (Ask for a text message, Tell customer a person will reply, Send AI reply); Google Sheets OAuth2 API (Load FAQ from Google Sheets, Find earlier messages, Log conversation in Sheets); OpenAI (OpenAI chat model); Slack API (Alert team in Slack (handoff)).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `GOOGLE_SHEET_ID`, `SLACK_CHANNEL`, `WHATSAPP_PHONE_NUMBER_ID`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. Set up the WhatsApp Business Platform (Cloud API) in a Meta developer app, and create the two n8n credentials: **WhatsApp OAuth** (app ID and secret, for the trigger) and **WhatsApp** (access token and business account ID, for sending).
5. Fill the **FAQ** tab with your real questions and answers. `sample-data/faq.csv` is a starting point.
6. Simple Memory lives in n8n's memory and resets when n8n restarts. For long-term memory, swap it for Postgres or Redis Chat Memory with the same session key.
7. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
8. Test it (below), then publish.

## Test it
Publish the workflow (Meta only sends events to the production URL), then send WhatsApp messages to your business number from your own phone. The JSON files in `sample-data/` show what the trigger receives for each case and can be pinned on the trigger to test inside the editor.

**Expected result**
- "Hi, what time do you open on Saturday?" (`whatsapp-message.json`) → a short reply using the FAQ answer (Saturday 9:00 to 13:00) and a **Conversations** row with Handoff `no`.
- "I want to speak to a manager now." (`whatsapp-angry.json`) → a Slack message headed "WhatsApp handoff (angry)" with the latest and earlier messages, the customer gets "A team member will reply shortly.", and the row shows Handoff `yes`, reason `angry`.
- A delivery receipt (`whatsapp-status-update.json`) → nothing happens.
- A voice note → "Thanks for your message! I can only read text right now…" and a row with Message Type `audio`.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- WhatsApp, Sheets, Slack and the AI agent retry 3 times, 2 seconds apart.
- If the AI's answer does not match the expected JSON, the run fails instead of sending a broken reply, and **05 Global error handler** alerts the team.
- Anything that still fails is reported by **05 Global error handler**.

## Other uses
- Stop the bot replying while a person is handling the chat: check **Conversations** for a recent handoff before calling the agent.
- Use a vector store tool instead of the FAQ tab for long documents (see workflows 06 and 07).
- Change the handover rules or tone in the agent's system message.
- Send handovers to a helpdesk (Zendesk, Freshdesk) instead of Slack.
- Use Claude instead: swap the **OpenAI chat model** sub-node for an **Anthropic Chat Model**.
