# Shopify orders and abandoned-cart recovery

Logs every order, flags big ones and VIPs, and wins back abandoned carts.

*Add canvas screenshot: save it as `workflow.png` in this folder.*

## Status
Ready to import

> **Built-in nodes vs HTTP Request.** Orders arrive through the built-in **Shopify Trigger**. Customer spend, VIP tags, abandoned checkouts and order look-ups use the **Shopify GraphQL Admin API** via **HTTP Request**, because n8n's Shopify node has no abandoned-checkout or tagging actions.
>
> If Shopify's own abandoned-checkout emails are switched on, turn them off (or turn this branch off) so customers are not emailed twice.

## What it does
1. When an order is placed, it is added to Google Sheets.
2. Orders at or above your threshold are posted to Slack.
3. If the customer has an account and has spent at least your VIP amount in total, they are tagged `VIP` in Shopify (once).
4. Every 30 minutes, n8n looks for new abandoned checkouts that have an email address and logs each one.
5. After 1 hour, if they have not ordered, they get a short personal email about the items left in the cart.
6. After another 24 hours, if they still have not ordered, they get one reminder, with a discount code if you set one. Each step is logged.

## Diagram

```mermaid
flowchart LR
  n0(["New Shopify order"])
  n1["Pick order details"]
  n2["Log order in Sheets"]
  n3{"Big order?"}
  n4["Alert team about big order"]
  n5{"Has a customer account?"}
  n6["Get customer lifetime spend"]
  n7{"VIP and not tagged yet?"}
  n8["Tag customer as VIP"]
  n9(["Every 30 minutes"])
  n10["Get recent abandoned checkouts"]
  n11["Split checkouts"]
  n12["Has an email?"]
  n13["Read recovery log"]
  n14["Keep only new checkouts"]
  n15["Log checkout as started"]
  n16["Wait 1 hour"]
  n17["Check for an order"]
  n18{"Bought already?"}
  n19["Mark as purchased"]
  n20["Write a personal line with Claude"]
  n21[/"Claude chat model"/]
  n22["Send recovery email"]
  n23["Mark first email sent"]
  n24["Wait 24 hours"]
  n25["Check again for an order"]
  n26{"Bought after first email?"}
  n27["Mark as recovered"]
  n28["Send reminder with discount"]
  n29["Mark reminder sent"]
  n0 --> n1
  n1 --> n2
  n2 --> n3
  n3 -->|"yes"| n4
  n3 -->|"no"| n5
  n4 --> n5
  n5 -->|"yes"| n6
  n6 --> n7
  n7 -->|"yes"| n8
  n9 --> n10
  n10 --> n11
  n11 --> n12
  n12 --> n13
  n13 --> n14
  n14 --> n15
  n15 --> n16
  n16 --> n17
  n17 --> n18
  n18 -->|"yes"| n19
  n18 -->|"no"| n20
  n20 --> n22
  n22 --> n23
  n23 --> n24
  n24 --> n25
  n25 --> n26
  n26 -->|"yes"| n27
  n26 -->|"no"| n28
  n28 --> n29
  n21 -.->|"model"| n20
```

## Setup
1. **Google Sheet** (set `GOOGLE_SHEET_ID`) with these tabs and headers in row 1:
   - **Orders**: `Order`, `Created At`, `Customer`, `Email`, `Total`, `Currency`, `Items`
   - **Cart Recovery**: `Checkout ID`, `Email`, `First Name`, `Items`, `Checkout URL`, `Created At`, `Status`, `Email 1 Sent At`, `Email 2 Sent At`, `Updated At`
2. **Credentials in n8n:** Shopify Access Token API (New Shopify order, Get customer lifetime spend, Tag customer as VIP, Get recent abandoned checkouts, Check for an order, Check again for an order); Google Sheets OAuth2 API (Log order in Sheets, Read recovery log, Log checkout as started, Mark as purchased, Mark first email sent, Mark as recovered, Mark reminder sent); Slack API (Alert team about big order); Anthropic (Claude chat model); Gmail OAuth2 API (Send recovery email, Send reminder with discount).
3. **Environment variables** (see [`.env.example`](../../.env.example)): `BUSINESS_NAME`, `GOOGLE_SHEET_ID`, `ORDER_ALERT_THRESHOLD`, `RECOVERY_DISCOUNT_CODE`, `SHOPIFY_API_VERSION`, `SHOPIFY_STORE_DOMAIN`, `SLACK_CHANNEL`, `VIP_SPEND_THRESHOLD`. n8n 2.x blocks `$env` unless `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`; on n8n Cloud, replace each `{{ $env.NAME }}` with your value.
4. In Shopify, create a custom app with Admin API scopes `read_orders`, `read_customers`, `write_customers` and `read_checkouts` (abandoned checkouts), install it, and create a **Shopify Access Token** credential in n8n.
5. Only email people who have agreed to marketing where the law requires it (for example GDPR); filter on email-marketing consent if needed.
6. Import **05 Global error handler** first, then this `workflow.json` (**Create workflow → ⋯ → Import from file**). Pick your credentials in each node and check **Workflow settings → Error workflow** is 05.
7. Test it (below), then publish.

## Test it
Branch A: place a test order in your store (or pin `sample-data/shopify-order-webhook.json` on **New Shopify order** and click **Execute workflow**). Branch B: abandon a checkout with an email address on your store, then run the 30-minute branch.

**Expected result**
- Order #1042 for 248.00 USD from Casey Diaz is added to **Orders**, and with `ORDER_ALERT_THRESHOLD=200` Slack shows "Big order #1042: 248 USD from Casey Diaz".
- With the spend in `customer-spend-response.json` (1240.00) and `VIP_SPEND_THRESHOLD=1000`, the customer gets the `VIP` tag.
- With `abandoned-checkouts-response.json`, only Robin's checkout is processed (the other has no email). It is logged as `waiting`, and if no order appears after an hour Robin gets "You left something in your cart" with the cart link.
- If there is still no order 24 hours later, Robin gets "Still thinking it over?" with code COMEBACK10 (when set), and the row ends as `reminder sent`. If Robin buys in between, the row shows `purchased` or `recovered` instead.

Sample files are in [`sample-data/`](sample-data/).

## If something fails
- Every Shopify, Sheets, Slack, Claude and Gmail step retries 3 times, 2 seconds apart.
- Checkouts are logged before any email is sent, so a retry or a second poll never starts a second sequence.
- Waiting runs are stored by n8n, so restarts do not lose them (use a database-backed n8n in production).

## Other uses
- Change the waiting times (1 hour, 24 hours) in the two Wait nodes.
- Add a third email or an SMS reminder with Twilio.
- Create a unique, single-use discount with the GraphQL `discountCodeBasicCreate` mutation instead of a shared code.
- Send VIPs to Klaviyo or your email tool as well as tagging them.
