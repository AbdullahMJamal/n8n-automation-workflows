# Content repurposing engine

Turns one video or recording into four ready-to-edit pieces of content.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

> **Built-in nodes vs HTTP Request.** YouTube transcripts use the official **YouTube Data API** (`captions.list` and `captions.download`) via **HTTP Request**, because n8n's YouTube node cannot download captions. YouTube only allows the channel that owns a video to download its captions, so this works for videos on your own (or your client's) channel. For other people's videos, swap in a transcript service you are allowed to use.

## What it does
1. Someone fills in a short form with their name, email and either a YouTube link or a Google Drive audio file ID.
2. For YouTube, the video's caption track is downloaded (a human-made one if there is one) and turned into plain text.
3. For audio, the file is downloaded from Drive and transcribed with OpenAI.
4. Claude writes four drafts side by side: blog post, LinkedIn post, X thread and newsletter section.
5. All four are put into one Google Doc, and the link is emailed to the person who asked.

## Diagram

```mermaid
flowchart LR
  n0(["Repurposing request form"])
  n1["Read the request"]
  n2{"YouTube or audio?"}
  n3["Stop - no video or audio given"]
  n4["List YouTube caption tracks"]
  n5["Download captions"]
  n6["Turn captions into plain text"]
  n7["Download audio from Drive"]
  n8["Transcribe audio with OpenAI"]
  n9["Use audio transcript"]
  n10["Prepare transcript"]
  n11[/"Claude chat model"/]
  n12["Write blog post draft"]
  n13["Write LinkedIn post"]
  n14["Write X thread"]
  n15["Write newsletter section"]
  n16["Wait for all four drafts"]
  n17["Assemble the document"]
  n18["Create Google Doc"]
  n19["Write drafts into the doc"]
  n20["Email the doc link"]
  n0 --> n1
  n1 --> n2
  n2 -->|"YouTube"| n4
  n2 -->|"Audio"| n7
  n2 -->|"Nothing given"| n3
  n4 --> n5
  n5 --> n6
  n6 --> n10
  n7 --> n8
  n8 --> n9
  n9 --> n10
  n10 --> n12
  n10 --> n13
  n10 --> n14
  n10 --> n15
  n12 --> n16
  n11 -.->|"model"| n12
  n11 -.->|"model"| n13
  n11 -.->|"model"| n14
  n11 -.->|"model"| n15
  n13 --> n16
  n14 --> n16
  n15 --> n16
  n16 --> n17
  n17 --> n18
  n18 --> n19
  n19 --> n20
```

## Setup
1. **Credentials in n8n:** YouTube OAuth2 API (List YouTube caption tracks, Download captions); Google Drive OAuth2 API (Download audio from Drive); OpenAI (Transcribe audio with OpenAI); Anthropic (Claude chat model); Google Docs OAuth2 API (Create Google Doc, Write drafts into the doc); Gmail OAuth2 API (Email the doc link).
2. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `REPURPOSE_DOCS_FOLDER_ID`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
3. Create a **YouTube OAuth2** credential while logged in as the channel that owns the videos (enable the YouTube Data API v3 in your Google Cloud project).
4. Share the form URL (shown on **Repurposing request form**) with your team.
5. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
6. Test it (below), then publish.

## Test it
Open the form's test URL (click **Execute workflow** first) and submit one of your own YouTube videos with captions, or an audio file ID. The JSON files in `sample-data/` show the form values.

**Expected result**
- For `sample-captions.srt`, the transcript becomes plain text: "Hi everyone, today I want to talk about three small habits… See you next time." (no numbers or timings).
- A Google Doc titled "Repurposed content - <source> - <date>" with four sections: BLOG POST DRAFT, LINKEDIN POST, X THREAD, NEWSLETTER SECTION.
- An email to the requester with the doc link.
- A form with neither a link nor a file ID stops with "The form was submitted without a valid YouTube link or Drive file ID." and an error alert.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- YouTube, Drive, OpenAI, Claude, Google Docs and Gmail steps retry 3 times, 2 seconds apart.
- A video with no caption tracks, or one you do not own, fails at **Download captions** and is reported by **05 Global error handler**.
- Audio over 25 MB fails at the transcription step (split or compress it first).

## Other uses
- Add formats (Instagram caption, YouTube Shorts script) with another LLM chain and one more Merge input.
- Accept uploads directly by adding a file field to the form instead of a Drive file ID.
- Write each format into its own Google Doc, or post the LinkedIn draft to Slack for approval.
- Give the writers your brand voice by adding it to each system message.
