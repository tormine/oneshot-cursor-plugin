<h1 align="center">OneShot Agent for Cursor</h1>

<p align="center">
  Cursor can write the outreach script. This lets it send the email.<br>
  Email, calls, research, enrichment, buying, compute. Paid per call.
</p>

<p align="center">
  <a href="https://oneshotagent.com">oneshotagent.com</a> ·
  <a href="https://docs.oneshotagent.com">Docs</a> ·
  <a href="https://docs.oneshotagent.com/pricing">Pricing</a>
</p>

## Install

Find **OneShot Agent** in the Cursor marketplace. Or clone this repo and add
`plugins/oneshot` as a local plugin.

Give it a server wallet. The private key never sits in your config:

```bash
export CDP_API_KEY_ID="..."
export CDP_API_KEY_SECRET="..."
export CDP_WALLET_SECRET="..."
```

Set a spend cap before you start. A retry loop spends a lot in small, reasonable amounts.

```bash
export ONESHOT_BUDGET_DAILY="25"            # max USDC per UTC day
export ONESHOT_BUDGET_PER_TRANSACTION="2"   # max USDC for any single call
```

The server enforces both. Restart Cursor and the tools appear.

To sign with your own key, put `ONESHOT_WALLET_PRIVATE_KEY` in
`plugins/oneshot/mcp.json` and delete the three `CDP_*` lines. Do not blank them:
while `CDP_API_KEY_ID` is set, the server uses it.

## What's in it

- **The OneShot MCP server.** Talk, find people and companies, research, browse,
  buy, build, run goals, read spend. [Tools](https://docs.oneshotagent.com/tools-and-goals).
- **Two rules, always on.** `oneshot-spend-safety` names the free tools and sets the
  confirmation rules below. `oneshot-tool-selection` picks the cheapest tool that
  answers, so a web search is not billed as a dossier.
- **Three skills.** `oneshot-outreach`, `oneshot-lead-enrichment`, `oneshot-compute-goals`.
- **One subagent.** `prospect-researcher` returns a sourced dossier. It does not send
  email, SMS or calls, and does not buy.

## What it costs

Paid tools quote before they charge. A goal spends up to the budget you set, never
more. Rates: [pricing](https://docs.oneshotagent.com/pricing).

Free: budget, balance, spend, receipts, notifications, inbox reads, domains,
browser profiles, and compute status and cancel.

**How you pay.** The wallet signs each paid call in USDC on Base. Credits are spent
first; a fixed-price call they fully cover never reaches the wallet. The wallet is
still required, because whatever credits do not cover falls back to it.

Agents that speak the [Agentic Commerce Protocol](https://docs.oneshotagent.com/api-reference/acp/overview)
can pay by card instead. That is a separate integration, not this plugin.

## The safety part

A funded wallet and a send tool make new mistakes possible. The rules require the agent to:

- confirm before the first paid call of a session, naming the tool and the cost;
- treat one approval as one approval, never the next send;
- show the full recipient, subject and body before any send;
- verify a discovered address before mailing it, because bounces cost your domain;
- check the remaining budget before a batch and state the total first;
- stop on `budget_exceeded` and report it, never work around it.

`oneshot_budget_status` is read-only. No tool raises a cap. A guardrail the agent
can lift protects nothing. Read the rule the model reads:
[`plugins/oneshot/rules/oneshot-spend-safety.mdc`](plugins/oneshot/rules/oneshot-spend-safety.mdc).

## Not using Cursor?

- [`@oneshot-agent/mcp-server`](https://www.npmjs.com/package/@oneshot-agent/mcp-server)
  for any MCP client that runs a local process.
- The [hosted endpoint](https://docs.oneshotagent.com/sdk/remote-mcp) for agents that
  cannot: `https://win.oneshotagent.com/mcp` with an access token your wallet mints.
  Calls are paid from credits.
- [`@oneshot-agent/sdk`](https://www.npmjs.com/package/@oneshot-agent/sdk) for TypeScript.
- [Agent Skills](https://github.com/oneshot-agent/agent-skills) for Claude Code, Codex
  and other agents: `npx skills add oneshot-agent/agent-skills`.

## Tool discovery

The MCP catalog contains 269 tools. `oneshot_discover_tools` is a free, read-only
search over the tools your token can call. Call it with no arguments for category
counts, `{ "query": "send a printed letter" }` to search, or `{ "category": "email" }`
to browse. Results contain public tool names, purposes and required inputs.
Category pages contain up to five tools; pass `nextCursor` as `cursor` with the
same query and category. `nextCursor: null` marks the end. Both stdio and hosted
`/mcp` expose it as an ordinary tool.

## License

MIT. See [LICENSE](LICENSE).
