# n8n workflow backup to GitHub

Backs up every n8n workflow to GitHub every night, with history.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

## What it does
1. Every night at 02:00, n8n lists all workflows through its own API and fetches each one in full.
2. Each workflow is cleaned: credential IDs and pinned test data are removed, and fields that change on every save are dropped.
3. The current copy is read from the GitHub repo.
4. New workflows are created as files, changed ones are updated, and unchanged ones are skipped. Each change is its own commit: `backup: <workflow name> <date>`.
5. Slack gets a summary of what was created and updated.

## Diagram

```mermaid
flowchart LR
  n0(["Every day at 02:00"])
  n1["List all workflows"]
  n2["Get full workflow JSON"]
  n3["Clean workflow for backup"]
  n4["Get current file from GitHub"]
  n5["Read file text"]
  n6{"Changed since last backup?"}
  n7["Update file in GitHub"]
  n8["Unchanged - skip"]
  n9["Create file in GitHub"]
  n10["Note updated"]
  n11["Note created"]
  n12["Collect changes"]
  n13["Bundle the changes"]
  n14["Post backup summary to Slack"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 --> n4
  n4 --> n5
  n4 -->|"error"| n9
  n5 --> n6
  n6 -->|"yes"| n7
  n6 -->|"no"| n8
  n7 --> n10
  n9 --> n11
  n10 --> n12
  n11 --> n12
  n12 --> n13
  n13 --> n14
```

## Setup
1. **Credentials in n8n:** n8n API (List all workflows, Get full workflow JSON); GitHub API (Get current file from GitHub, Update file in GitHub, Create file in GitHub); Slack API (Post backup summary to Slack).
2. **Environment variables** (see [`.env.example`](../../.env.example)): `GITHUB_BRANCH`, `GITHUB_OWNER`, `GITHUB_REPO`, `SLACK_CHANNEL`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
3. In n8n, create an API key (**Settings → n8n API**) and an **n8n API** credential with your instance's base URL. The n8n public API is not available on every n8n Cloud plan; check yours.
4. Create a **private** GitHub repo for backups and a fine-grained token with **Contents: read and write** on that repo, then a **GitHub API** credential.
5. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
6. Test it (below), then publish.

## Test it
Set the variables, then click **Execute workflow**. `sample-data/n8n-api-workflow.json` shows what the n8n API returns for one workflow.

**Expected result**
- First run: one commit per workflow, such as `backup: Sample: new lead alert 2026-12-17` creating `workflows/sample-new-lead-alert-abc123SampleWf01.json`, and Slack: "N created, 0 updated".
- In the committed file, the Slack credential appears as `{ "name": "Slack bot token" }` with no ID, and there is no `pinData`, `updatedAt` or `versionId`.
- Run again without changes: nothing is committed and nothing is posted.
- Edit one workflow and run again: one "updated" commit and "0 created, 1 updated" in Slack.
- Archived workflows are not backed up.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- n8n API, GitHub and Slack calls retry 3 times, 2 seconds apart.
- A file that does not exist yet (404) is expected and goes to **Create file in GitHub**. Other GitHub errors (for example a bad token) make the create step fail, and **05 Global error handler** reports it.
- Workflow JSON can still contain secrets typed directly into node fields (not credentials). Keep the backup repo private and use credentials for secrets.

## Other uses
- Back up only some workflows by filtering on tags in **List all workflows**.
- Commit everything in one commit per night by switching to the Git node with a local clone.
- Also back up credentials metadata (names and types only) with the n8n API **Credential** resource.
- Renaming a workflow creates a new file name; delete the old file in GitHub, or name files by ID only.

## How to restore a workflow from GitHub
1. Open the backup repo, find `workflows/<name>-<id>.json` and open the commit you want in the file's **History**.
2. Download the raw file, then in n8n use **Workflows → Create → ⋯ → Import from File** (or `n8n import:workflow --input=<file>`).
3. Reconnect credentials: the file keeps each credential's name but not its ID, so open each node with a warning and pick the matching credential.
4. If you import with the CLI, the original workflow ID is kept and the existing workflow is overwritten. Through the editor, it is imported as a new workflow.

## Using this for simple TEST → PROD promotion
1. Run this workflow on your **TEST** n8n instance, committing to a branch such as `test` (set `GITHUB_BRANCH=test`).
2. When a workflow is ready, open a pull request from `test` to `main` in GitHub. The diff shows exactly what changed, and someone can review it.
3. After merging, import the file from `main` on your **PROD** instance (`n8n import:workflow --input=<file>`), reconnect any new credentials, and activate it.
4. Keep environment-specific values (URLs, channels, sheet IDs) in environment variables, as every workflow in this repo does, so the same JSON works on both instances.
