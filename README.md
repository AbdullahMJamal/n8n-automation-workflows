# n8n Automation Workflows

I'm Abdullah, an AI automation engineer. This repo holds 21 ready-to-import n8n workflows: AI agents, document extraction, RAG assistants that answer from a company's own files, voice-receptionist backends, CRM and e-commerce automations. Each one has a plain-English README, fictional sample data to test with, retries on its API steps, and a shared error handler that alerts the team when anything fails.

| # | Workflow | Outcome | Status | Stack |
|---|---|---|---|---|
| 01 | [Website enquiry instant reply](workflows/01-website-enquiry-reply/) | Replies to every website enquiry in under a minute | Ready to import | Webhook, IF, Basic LLM Chain + Claude, Gmail, Google Sheets, Slack, Respond to Webhook |
| 02 | [Inbox AI agent](workflows/02-inbox-ai-agent/) | Sorts every new email and has a reply draft waiting for you | Ready to import | Gmail Trigger, AI Agent + OpenAI, Structured Output Parser, Simple Memory, Gmail (draft), HubSpot |
| 03 | [Document Data Extractor](workflows/03-document-data-extractor/) | Turns documents dropped in Google Drive into checked rows in Google Sheets | Built and used | Google Drive Trigger, HTTP Request (LlamaParse), Information Extractor + OpenAI, Code, Google Sheets, Google Drive, Discord |
| 04 | [Lead scoring and CRM sync](workflows/04-lead-scoring-crm-sync/) | Scores every new lead in seconds and flags the hot ones | Ready to import | Webhook, HTTP Request, HTML, Basic LLM Chain + Claude, HubSpot, IF, Slack |
| 05 | [Global error handler](workflows/05-global-error-handler/) | Tells you the moment any automation fails, with a link to fix it | Ready to import | Error Trigger, Edit Fields, Slack, Send Email (SMTP) |
| 06 | [RAG document ingestion](workflows/06-rag-document-ingestion/) | Makes every document you drop into Drive searchable by AI | Ready to import | Google Drive Trigger, Default Data Loader, Recursive Character Text Splitter, OpenAI Embeddings, Supabase Vector Store |
| 07 | [RAG chat with citations](workflows/07-rag-chat-with-citations/) | Answers questions from your own documents, with sources | Ready to import | Chat Trigger, AI Agent + OpenAI, Supabase Vector Store (tool), Simple Memory |
| 08 | [Voice receptionist tools backend](workflows/08-voice-receptionist-backend/) | Lets an AI voice receptionist check the diary, book, text and log calls | Ready to import | Webhook (header auth), Split Out, Switch, Google Calendar, Twilio, Google Sheets, Merge, Respond to Webhook |
| 09 | [Missed-call text-back](workflows/09-missed-call-text-back/) | Texts back every missed caller within seconds | Ready to import | Webhook, IF, Respond to Webhook (TwiML), Twilio, Google Sheets, Slack |
| 10 | [Google review request](workflows/10-google-review-request/) | Asks every happy customer for a Google review, with one polite reminder | Ready to import | Schedule Trigger, Google Sheets, Code, Twilio, Gmail, Webhook (click tracker) |
| 11 | [Daily KPI report](workflows/11-daily-kpi-report/) | Sends a 5-line summary of yesterday's numbers every morning at 8 | Ready to import | Schedule Trigger, Google Sheets, Code, Basic LLM Chain + Claude, Gmail, Slack |
| 12 | [Lead list scraping pipeline](workflows/12-lead-list-scraping/) | Builds a clean, de-duplicated lead list from a public directory every week | Ready to import | Schedule Trigger, HTTP Request, HTML, Split Out, Code, Google Sheets, Stop and Error |
| 13 | [WhatsApp AI support agent](workflows/13-whatsapp-ai-support-agent/) | Answers WhatsApp questions from your FAQ and hands tricky ones to a person | Ready to import | WhatsApp Trigger, Google Sheets, Aggregate, AI Agent + OpenAI, Simple Memory, Structured Output Parser, WhatsApp Business Cloud, Slack |
| 14 | [AI social content pipeline](workflows/14-ai-social-content-pipeline/) | Turns your content calendar into ready-to-approve posts and publishes them after a yes | Ready to import | Schedule Trigger, Google Sheets, Basic LLM Chain + Claude, HTTP Request (OpenAI Images, Instagram Graph API), Google Drive, Slack (send and wait), LinkedIn |
| 15 | [Content repurposing engine](workflows/15-content-repurposing-engine/) | Turns one video or recording into four ready-to-edit pieces of content | Ready to import | n8n Form Trigger, Switch, HTTP Request (YouTube Data API), OpenAI (Whisper), Basic LLM Chain + Claude ×4, Merge, Google Docs, Gmail |
| 16 | [Shopify orders and abandoned-cart recovery](workflows/16-shopify-orders-cart-recovery/) | Logs every order, flags big ones and VIPs, and wins back abandoned carts | Ready to import | Shopify Trigger, HTTP Request (Shopify GraphQL), Google Sheets, Slack, Wait, Basic LLM Chain + Claude, Gmail, Code |
| 17 | [Appointment reminders and no-show reducer](workflows/17-appointment-reminders/) | Reminds every customer before their appointment and lets them confirm by text | Ready to import | Schedule Trigger ×2, Google Calendar, Google Sheets, Code, Twilio, Gmail, Webhook (SMS replies), Switch, Slack |
| 18 | [Competitor price monitor](workflows/18-competitor-price-monitor/) | Checks competitor prices every day and alerts you when they move | Ready to import | Schedule Trigger ×2, Google Sheets, Loop Over Items, HTTP Request, HTML, Wait, Code, Slack, Gmail, Basic LLM Chain + Claude |
| 19 | [GoHighLevel bridge](workflows/19-gohighlevel-bridge/) | Enriches and scores every new GoHighLevel lead and updates the CRM automatically | Ready to import | Webhook (header auth), HTTP Request (GoHighLevel API v2), HTML, Basic LLM Chain + Claude, Twilio, Slack, Respond to Webhook |
| 20 | [n8n workflow backup to GitHub](workflows/20-n8n-backup-to-github/) | Backs up every n8n workflow to GitHub every night, with history | Ready to import | Schedule Trigger, n8n API, Code, GitHub, Extract from File, Merge, Aggregate, Slack |
| 21 | [Letting Agent Enquiry Handler](workflows/21-letting-agent-enquiry-handler/) | Replies to every lettings enquiry within a minute, logs it and alerts the team to the important ones | Ready to import | Gmail Trigger, Code, IF, Gmail, Google Sheets, Schedule Trigger |

## By industry

**Clinics and local services**
- 01 [Website enquiry instant reply](workflows/01-website-enquiry-reply/): Replies to every website enquiry in under a minute
- 08 [Voice receptionist tools backend](workflows/08-voice-receptionist-backend/): Lets an AI voice receptionist check the diary, book, text and log calls
- 09 [Missed-call text-back](workflows/09-missed-call-text-back/): Texts back every missed caller within seconds
- 10 [Google review request](workflows/10-google-review-request/): Asks every happy customer for a Google review, with one polite reminder
- 13 [WhatsApp AI support agent](workflows/13-whatsapp-ai-support-agent/): Answers WhatsApp questions from your FAQ and hands tricky ones to a person
- 17 [Appointment reminders and no-show reducer](workflows/17-appointment-reminders/): Reminds every customer before their appointment and lets them confirm by text
- 21 [Letting Agent Enquiry Handler](workflows/21-letting-agent-enquiry-handler/): Replies to every lettings enquiry within a minute, logs it and alerts the team to the important ones

**E-commerce**
- 14 [AI social content pipeline](workflows/14-ai-social-content-pipeline/): Turns your content calendar into ready-to-approve posts and publishes them after a yes
- 16 [Shopify orders and abandoned-cart recovery](workflows/16-shopify-orders-cart-recovery/): Logs every order, flags big ones and VIPs, and wins back abandoned carts
- 18 [Competitor price monitor](workflows/18-competitor-price-monitor/): Checks competitor prices every day and alerts you when they move

**Agencies and SaaS**
- 02 [Inbox AI agent](workflows/02-inbox-ai-agent/): Sorts every new email and has a reply draft waiting for you
- 04 [Lead scoring and CRM sync](workflows/04-lead-scoring-crm-sync/): Scores every new lead in seconds and flags the hot ones
- 12 [Lead list scraping pipeline](workflows/12-lead-list-scraping/): Builds a clean, de-duplicated lead list from a public directory every week
- 19 [GoHighLevel bridge](workflows/19-gohighlevel-bridge/): Enriches and scores every new GoHighLevel lead and updates the CRM automatically

**Content creators**
- 14 [AI social content pipeline](workflows/14-ai-social-content-pipeline/): Turns your content calendar into ready-to-approve posts and publishes them after a yes
- 15 [Content repurposing engine](workflows/15-content-repurposing-engine/): Turns one video or recording into four ready-to-edit pieces of content

**Operations**
- 03 [Document Data Extractor](workflows/03-document-data-extractor/): Turns documents dropped in Google Drive into checked rows in Google Sheets
- 05 [Global error handler](workflows/05-global-error-handler/): Tells you the moment any automation fails, with a link to fix it
- 06 [RAG document ingestion](workflows/06-rag-document-ingestion/): Makes every document you drop into Drive searchable by AI
- 07 [RAG chat with citations](workflows/07-rag-chat-with-citations/): Answers questions from your own documents, with sources
- 11 [Daily KPI report](workflows/11-daily-kpi-report/): Sends a 5-line summary of yesterday's numbers every morning at 8
- 20 [n8n workflow backup to GitHub](workflows/20-n8n-backup-to-github/): Backs up every n8n workflow to GitHub every night, with history

## Import a workflow
1. Import **05 Global error handler** first: every other workflow uses it as its error workflow.
2. In n8n, click **Create workflow → ⋯ → Import from file** and choose the `workflow.json` from the workflow's folder.
3. Re-select your own credentials in each node (they are left empty in this repo).
4. Set the environment variables the workflow uses (see [`.env.example`](.env.example)), or replace each `{{ $env.NAME }}` with your own value.
5. In **Workflow settings → Error workflow**, check that **05 Global error handler** is selected, then publish.

Built and import-tested on n8n 2.50. Each workflow's README has its setup and a test you can run with the files in its `sample-data/` folder.

## Notes
- No credentials are included: every credential is left empty, so you connect your own after importing.
- All sample data is fictional (Acme Dental, Acme Lettings, example.com addresses, reserved 555 and Ofcom drama phone numbers).
- `node scripts/validate.mjs` checks every workflow (structure, connections, empty credentials, error workflow, no secrets). GitHub Actions runs it on every push and pull request.

## Need one built for you?
Need one built for you? I build custom n8n automations on Upwork: [My Upwork profile](https://www.upwork.com/freelancers/~013a5f0d83ce745ebe)

## License
MIT. See [LICENSE](LICENSE).
