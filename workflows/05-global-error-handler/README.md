# Global error handler

Tells you the moment any automation fails, with a link to fix it.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. Another workflow fails (after its own retries).
2. n8n starts this workflow with the details of the failure.
3. The workflow name, the step that failed, the error message and a link to the run are tidied up.
4. A Slack alert is posted to your errors channel.
5. An email with the same details is sent.

## Diagram

```mermaid
flowchart LR
  n0(["When any workflow fails"])
  n1["Format error details"]
  n2["Post error alert to Slack"]
  n3["Email error report"]
  n0 --> n1
  n1 --> n2
  n1 --> n3
```

## Setup
1. **Credentials in n8n:** Slack API (Post error alert to Slack); SMTP (Email error report).
2. **Environment variables** (see [`.env.example`](../../.env.example)): `ALERT_FROM_EMAIL`, `ERROR_ALERT_EMAIL`, `SLACK_ERROR_CHANNEL`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
3. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
4. Test it (below), then publish.

## Test it
n8n only runs error workflows for real (production) executions, not when you click **Execute workflow** on the failing workflow. Two easy ways to test:

- Open this workflow, pin `sample-data/error-trigger-payload.json` as the output of **When any workflow fails**, and click **Execute workflow**.
- Or create a small workflow with a **Schedule Trigger** (every minute) and a **Stop and Error** node, set its error workflow to this one, and publish it for a minute.

**Expected result**
- Slack: ":rotating_light: Workflow failed: 01 Website enquiry instant reply", failed node "Send reply email", the error message and the execution link.
- Email with the subject `n8n error: 01 Website enquiry instant reply failed at "Send reply email"`.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Slack and email both retry 3 times, 2 seconds apart.
- Slack runs first and is set to continue on fail, so if Slack is down the email still goes out.
- This workflow has no error workflow of its own, so a failure here cannot loop.

## Other uses
- Send alerts to Microsoft Teams, Discord or SMS by adding or swapping the alert nodes.
- Only alert for production runs by adding an IF on `executionMode`.
- Create a ticket (Jira, Linear, ClickUp) for every failure.
- Mention an on-call person in the Slack text, e.g. `<@U012345>`.
