# OneShot Cursor plugin

Source of truth for the **OneShot Agent** plugin in the Cursor marketplace. It
lives in the monorepo so it stays in step with `@oneshot-agent/mcp-server`, and is
mirrored to a public repo for submission — Cursor requires plugins to be open
source, and `tormine/oneshot` is private.

## Layout

Cursor expects the marketplace manifest at the **repo root**, so this directory is
shaped as a standalone repo and mirrored verbatim:

```
.cursor-plugin/marketplace.json     # lists the plugins in this repo
plugins/oneshot/
  .cursor-plugin/plugin.json        # the plugin manifest
  mcp.json                          # the OneShot MCP server (50 tools)
  rules/*.mdc                       # always-on spend safety + tool routing
  skills/<name>/SKILL.md            # outreach, enrichment, compute goals
  agents/*.md                       # prospect-researcher subagent
  assets/logo.svg                   # 1:1, background plate, marketplace display
  README.md                         # the marketplace listing page
scripts/validate.mjs                # layout check — run before every publish
scripts/publish.sh                  # mirror this tree to the public repo
```

## Working on it

```bash
node scripts/validate.mjs            # must pass before publishing
./scripts/publish.sh                 # dry run — shows what would change
./scripts/publish.sh --push          # commit + push the snapshot
```

To try it locally before publishing, point Cursor at
`plugins/oneshot` as a local plugin, or copy `mcp.json` into your project's
`.cursor/mcp.json` to exercise just the tools.

## Submitting to the marketplace

Submit at [cursor.com/marketplace/publish](https://cursor.com/marketplace/publish)
with the **public** repo URL. Every update is reviewed again before it ships, so
publish the snapshot first and submit after.

| Field | Value |
|---|---|
| Organization name | OneShot Agent |
| Organization handle | `oneshot-agent` |
| GitHub repository | the public mirror created by `publish.sh` |
| Website URL | `oneshotagent.com` |
| Logotype URL | a raw URL to `plugins/oneshot/assets/logo.svg` on the public repo |

## Keeping it honest

The tool names in the rules and skills are hand-maintained against
`packages/mcp-server/src/tools/`. When a tool is added or renamed there, update:

- `plugins/oneshot/rules/oneshot-spend-safety.mdc` — the free-tool list, if the
  new tool is free
- `plugins/oneshot/rules/oneshot-tool-selection.mdc` — the routing tables
- `plugins/oneshot/README.md` — the category table

A tool the rules do not mention still works; it just loses its spend guardrail,
which is the part that matters.
