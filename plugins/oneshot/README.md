# OneShot Agent for Cursor

Real-world actions for Cursor. Send email from a domain you own, place phone
calls, research people and companies, verify addresses, buy products, deploy
sites, and hand long-running objectives to an autonomous orchestrator.

Every paid call is priced per use — no subscription, no per-seat licence, no key to rotate
for each upstream vendor. This plugin pays with [x402](https://x402.org): the wallet
you configure signs each call in USDC on Base. OneShot also settles through Stripe for
agents that pay by card, and draws down a prepaid credit balance before charging
either rail.

## What you get

**50 MCP tools**, spanning:

| Category | Tools |
|---|---|
| Communication | Email, SMS, and voice calls with a stated objective |
| Inbox | Read replies to anything you sent |
| Research | Web search, page-to-markdown, deep research with sources |
| People & companies | Search, enrichment, email discovery and verification |
| Person intelligence | Dossiers, socials, press, newsfeed, interests, interactions |
| Local & government | Main-street business discovery, SAM.gov solicitations |
| Web automation | Autonomous browser with persistent profiles |
| Commerce | Product search and purchase |
| Build | Deploy and update production websites |
| Compute | Autonomous goals with a budget cap |
| Analytics | Spend breakdown, receipts, return on compute spend |

**Two always-on rules** that keep the model from spending your money badly — free
versus paid tools, confirm-before-send, cheapest-sufficient-tool-first, and no
contacting anyone you have not approved.

**Three skills** for the workflows worth doing properly: outreach sequences, lead
enrichment batches, and autonomous compute goals.

**One subagent**, `prospect-researcher`, that runs the full research chain and
returns a sourced dossier — and is barred from sending anything.

## Setup

You need a funded wallet on Base. The recommended path is a
[Coinbase CDP Server Wallet](https://docs.cdp.coinbase.com/agentic-wallet/welcome),
which keeps private keys out of your config entirely:

```bash
export CDP_API_KEY_ID="..."
export CDP_API_KEY_SECRET="..."
export CDP_WALLET_SECRET="..."
```

Set a spend cap. Both are enforced server-side, and the model cannot raise them —
`oneshot_budget_status` is deliberately read-only:

```bash
export ONESHOT_BUDGET_DAILY="25"            # max USDC per UTC day
export ONESHOT_BUDGET_PER_TRANSACTION="2"   # max USDC for any single call
```

Restart Cursor. The `oneshot` MCP server starts on demand via `npx`.

### Using a raw private key instead

If you would rather sign with a key you hold, replace the three `CDP_*` entries in
`mcp.json` with a single `ONESHOT_WALLET_PRIVATE_KEY`. The server prefers CDP
whenever `CDP_API_KEY_ID` is set, so remove those entries rather than leaving them
blank.

## Costs

Paid tools quote before they charge, and the price depends on the tool — a web
search is a fraction of a cent; a voice call is priced per minute; a compute goal
spends up to the budget you set. Current rates:
[docs.oneshotagent.com/pricing](https://docs.oneshotagent.com/pricing).

Prices are the same on both rails. Through this plugin they settle in USDC from your
wallet; through Stripe's Agentic Commerce Protocol the identical catalog is priced in
USD and paid by card. Credits, if you hold any, are spent before either.

Free, unmetered tools: budget status, balance, spend breakdown, receipts, RoCS,
notifications, inbox reads, domain management, browser profile management, and all
compute status/cancel operations.

## Safety

These tools spend real money and contact real people. The bundled rules make the
model confirm before the first paid call, show you recipients and bodies before
any send, verify discovered addresses before mailing them, and stop rather than
work around a `budget_exceeded` error. Read `rules/oneshot-spend-safety.mdc` — it
is what the model reads.

## Links

- [oneshotagent.com](https://oneshotagent.com)
- [Documentation](https://docs.oneshotagent.com)
- [`@oneshot-agent/mcp-server`](https://www.npmjs.com/package/@oneshot-agent/mcp-server)
- [Remote MCP (hosted)](https://docs.oneshotagent.com/sdk/remote-mcp) — the same
  tools at `https://win.oneshotagent.com/mcp` for Grok Bot and other clients that
  cannot run a local process; access-token auth, credits billing
- [`@oneshot-agent/sdk`](https://www.npmjs.com/package/@oneshot-agent/sdk) — the
  TypeScript SDK this server wraps

MIT licensed.
