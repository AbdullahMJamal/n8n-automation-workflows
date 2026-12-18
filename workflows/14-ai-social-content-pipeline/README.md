# AI social content pipeline

Turns your content calendar into ready-to-approve posts and publishes them after a yes.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

> **Built-in nodes vs HTTP Request.** n8n has no Instagram node, so posting uses the **Instagram Graph API** (Meta's content publishing API) via **HTTP Request**. Images are made with the **OpenAI Images API** via **HTTP Request** because n8n's OpenAI node only returns PNG, and Instagram only accepts JPEG. LinkedIn, Google Drive, Sheets and Slack use built-in nodes.
>
> **Never auto-posts.** Nothing is published until someone clicks **Approve and post** in Slack.

## What it does
1. Every morning, n8n takes the next row with Status `idea` from your content calendar in Google Sheets.
2. Claude writes the caption, hashtags, alt text and an image prompt, following the brand rules stored in the workflow.
3. An image is created, saved to Google Drive and shared by link so Instagram can fetch it.
4. The draft is posted to Slack with **Approve and post** and **Reject** buttons, and the row is marked `awaiting approval`.
5. If approved, the post goes to Instagram and LinkedIn, and the row is updated with both links. If rejected (or no answer within 48 hours), the row is marked `rejected`.

## Diagram

```mermaid
flowchart LR
  n0(["Every day at 09:00"])
  n1["Get next idea from calendar"]
  n2["Brand voice rules"]
  n3["Write caption with Claude"]
  n4[/"Claude chat model"/]
  n5[/"Parse post"/]
  n6["Generate image with OpenAI"]
  n7["Turn image into a file"]
  n8["Save image to Google Drive"]
  n9["Share image by link"]
  n10["Mark idea awaiting approval"]
  n11["Ask for approval in Slack"]
  n12{"Approved?"}
  n13["Mark idea rejected"]
  n14["Create Instagram media container"]
  n15["Give Instagram time to process"]
  n16["Publish to Instagram"]
  n17["Get Instagram post link"]
  n18["Save Instagram link"]
  n19["Download image for LinkedIn"]
  n20["Post to LinkedIn"]
  n21["Mark idea as posted"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 --> n6
  n6 --> n7
  n7 --> n8
  n8 --> n9
  n9 --> n10
  n10 --> n11
  n11 --> n12
  n12 -->|"yes"| n14
  n12 -->|"no"| n13
  n14 --> n15
  n15 --> n16
  n16 --> n17
  n17 --> n18
  n18 --> n19
  n19 --> n20
  n20 --> n21
  n4 -.->|"model"| n3
  n5 -.->|"parser"| n3
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Content Calendar**: `Idea ID`, `Date`, `Idea`, `Notes`, `Status`, `Caption`, `Hashtags`, `Image Prompt`, `Image Link`, `Instagram URL`, `LinkedIn URL`, `Posted At`
2. **Credentials in n8n:** Google Sheets OAuth2 API (Get next idea from calendar, Mark idea awaiting approval, Mark idea rejected, Save Instagram link, Mark idea as posted); Anthropic (Claude chat model); OpenAI (Generate image with OpenAI); Google Drive OAuth2 API (Save image to Google Drive, Share image by link, Download image for LinkedIn); Slack API (Ask for approval in Slack); Header Auth (Create Instagram media container, Publish to Instagram, Get Instagram post link); LinkedIn OAuth2 API (Post to LinkedIn).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `GOOGLE_SHEET_ID`, `INSTAGRAM_ACCOUNT_ID`, `LINKEDIN_ORGANIZATION_ID`, `META_GRAPH_API_VERSION`, `SLACK_APPROVAL_CHANNEL`, `SOCIAL_IMAGE_FOLDER_ID`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. Instagram: you need an Instagram professional account linked to a Facebook Page, and a Meta app with `instagram_basic` and `instagram_content_publish`. Create a **Header Auth** credential with name `Authorization` and value `Bearer <your long-lived access token>`.
5. LinkedIn: connect a LinkedIn credential that can post for your company page.
6. Image hosting: Instagram downloads the image from a public URL. Google Drive "anyone with the link" files usually work, but Drive can serve a warning page for some files. If Instagram rejects the image URL, upload to public storage (for example S3 or Cloudinary) and use that URL instead.
7. Slack approval buttons need the Slack app to have interactivity enabled (n8n shows the request URL on the node).
8. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
9. Test it (below), then publish.

## Test it
Import `sample-data/content-calendar.csv` into the **Content Calendar** tab, then click **Execute workflow**.

**Expected result**
- IDEA-002 ("Why a 6-month check-up saves money later") is picked, because IDEA-001 is already `posted`.
- The row shows Status `awaiting approval` with a caption, 3 to 5 hashtags, the image prompt and a Drive image link. The Claude output has the shape of `sample-data/expected-post.json`.
- Slack shows the post with **Approve and post** and **Reject**.
- Approve → the post appears on Instagram and LinkedIn, and the row ends with Status `posted`, both URLs and Posted At.
- Reject → the row shows Status `rejected` and nothing is posted.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Every API step (Sheets, Claude, OpenAI Images, Drive, Slack, Instagram, LinkedIn) retries 3 times, 2 seconds apart.
- The row is updated after Instagram and again after LinkedIn, so if LinkedIn fails the post is not repeated on Instagram the next day.
- Anything that still fails is reported by **05 Global error handler** with the failed step.

## Other uses
- Change the brand voice, rules and image style in **Brand voice rules**.
- Approve in Google Sheets instead of Slack: replace the Slack step with a check of a `status` column on a schedule.
- Add Facebook Page posting with another Graph API call (`POST /{page-id}/photos`).
- Use a different image size (`1024x1536` for portrait) in **Generate image with OpenAI**.
- Post more than once a day by changing the schedule.
