<h1 align="center">OneShot Agent for Cursor</h1>

<p align="center">
  Real-world actions for your coding agent — email, phone calls, research,
  enrichment, commerce, and autonomous compute.<br>
  Priced per call. No subscription, no vendor keys to collect.
</p>

<p align="center">
  <a href="https://oneshotagent.com">oneshotagent.com</a> ·
  <a href="https://docs.oneshotagent.com">Docs</a> ·
  <a href="https://docs.oneshotagent.com/pricing">Pricing</a>
</p>

---

Cursor can already write the outreach script. This plugin lets it actually send the
email — from a domain you own, to an address it verified, after telling you what the
call will cost.

## Install

Find **OneShot Agent** in the Cursor marketplace, or clone this repo and point Cursor
at `plugins/oneshot` as a local plugin.

Then give it a wallet. The recommended path is a
[Coinbase CDP Server Wallet](https://docs.cdp.coinbase.com/agentic-wallet/welcome) —
no private key in your config:

```bash
export CDP_API_KEY_ID="..."
export CDP_API_KEY_SECRET="..."
export CDP_WALLET_SECRET="..."
```

**Set a spend cap before you start.** These tools move real money, and an agent in a
retry loop can spend a lot of individually-reasonable amounts:

```bash
export ONESHOT_BUDGET_DAILY="25"            # max USDC per UTC day
export ONESHOT_BUDGET_PER_TRANSACTION="2"   # max USDC for any single call
```

Both are enforced server-side. Restart Cursor and the tools appear.

Prefer to sign with a key you hold? Replace the three `CDP_*` entries in
`plugins/oneshot/mcp.json` with `ONESHOT_WALLET_PRIVATE_KEY`. Remove the `CDP_*` lines
rather than blanking them — the server prefers CDP whenever `CDP_API_KEY_ID` is set.

## What's in it

**50 MCP tools:**

| Category | What it does |
|---|---|
| Communication | Email with attachments, SMS, and voice calls that pursue a stated objective |
| Inbox | Read replies to anything the agent sent |
| Research | Web search, any URL as markdown, deep research with sources |
| People & companies | Search, enrichment, email discovery and verification |
| Person intelligence | Dossiers, socials, press, newsfeed, interests, interactions |
| Local & government | Main-street business discovery, SAM.gov solicitations by NAICS |
| Web automation | Autonomous browser with persistent logged-in profiles |
| Commerce | Product search and purchase |
| Build | Deploy and update production websites |
| Compute | Hand over an objective with a budget; the orchestrator plans and executes |
| Analytics | Spend breakdown, receipts, return on compute spend |

**Two always-on rules.** `oneshot-spend-safety` names the 23 free tools explicitly,
requires confirmation before the first paid call, treats one approval as
non-transferable to the next send, and requires verifying any address a tool
discovered before mailing it. `oneshot-tool-selection` routes between the 50 tools so
the agent doesn't pay for a deep dossier when a web search would have answered.

**Three skills** — outreach sequences, lead enrichment batches, and compute goals.

**One subagent.** `prospect-researcher` runs the full research chain and returns a
sourced dossier. It cannot send email, SMS, or calls, and cannot buy anything.

## What it costs

Paid tools quote before they charge. A web search is a fraction of a cent; a voice
call is priced per minute; a compute goal spends up to the budget you set. Current
rates: [docs.oneshotagent.com/pricing](https://docs.oneshotagent.com/pricing).

### How you pay

OneShot takes payment two ways, and this plugin uses the first:

- **x402 — USDC on Base.** The wallet you configure above signs each
  payment-required call and it settles on-chain. This is what the bundled MCP
  server does. A call that credits cover never reaches the signing step — the
  wallet is still required, because anything the credit balance does not cover
  falls back to it.
- **Stripe.** Agents that speak Stripe's
  [Agentic Commerce Protocol](https://docs.oneshotagent.com) buy the same tools with
  a card — discover the catalog, open a checkout session, pay with a shared payment
  token. No wallet, no crypto. That's a separate integration from this plugin.

Either way a **credit balance is drawn down first**, and a fixed-price call fully
covered by credits skips the payment step entirely.

Free and unmetered: budget status, balance, spend breakdown, receipts, RoCS,
notifications, inbox reads, domain management, browser profiles, and every compute
status and cancel operation.

## The safety part

An agent with a funded wallet and a send-email tool is a new category of mistake. The
bundled rules are the reason this is shippable rather than alarming:

- Confirm before the first paid call of a session, with the tool named and the cost stated
- Show the full recipient, subject, and body before any send — never a list you haven't seen
- Verify discovered addresses before mailing them; bounces cost your domain reputation
- Check the remaining budget before any batch, and state the implied total first
- On `budget_exceeded`, stop and report — never work around it

`oneshot_budget_status` is read-only by design. There is no tool that raises a cap,
because a guardrail the agent can lift isn't one. Read
[`plugins/oneshot/rules/oneshot-spend-safety.mdc`](plugins/oneshot/rules/oneshot-spend-safety.mdc)
— it's what the model reads.

## Not using Cursor?

The same tools are available as
[`@oneshot-agent/mcp-server`](https://www.npmjs.com/package/@oneshot-agent/mcp-server)
for any MCP client, the
[`@oneshot-agent/sdk`](https://www.npmjs.com/package/@oneshot-agent/sdk) for
TypeScript, and [Agent Skills](https://github.com/oneshot-agent/agent-skills) for
Claude Code, Codex, and 70+ other agents:

```bash
npx skills add oneshot-agent/agent-skills
```

## License

MIT — see [LICENSE](LICENSE).
