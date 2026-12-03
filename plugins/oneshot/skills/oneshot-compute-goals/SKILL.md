---
name: oneshot-compute-goals
description: Hand a multi-step objective to the OneShot compute orchestrator with a fixed USDC budget instead of chaining tool calls by hand. Use when a task needs planning, many tools, and more time than a single conversation turn.
---

# Autonomous compute goals

`oneshot_compute` takes an objective and a budget, plans the work, and executes it
across OneShot's tools without you driving each call. The budget is the contract:
it plans within the cap, and stops when the cap is reached.

## When to use it instead of calling tools yourself

Use compute when the work is open-ended — "find every dental practice in Austin
without a website and email each one", "monitor this competitor weekly". Drive the
tools yourself when the steps are known and few; the orchestrator charges for
planning, so a three-call chain you can already write out is cheaper by hand.

## Creating a goal

```
oneshot_compute:
  objective: "<what done looks like, not how to get there>"
  budget: <USDC cap>
```

The objective is the whole specification. Write what a finished result contains
and what it must not do — "do not contact anyone", "research only", "stop after 20
records" — because you will not be in the loop for each step. Confirm both the
objective and the budget with the developer before the call: this is the one tool
where a single approval authorizes many downstream paid actions.

Budget it against what the same work would cost by hand, plus the orchestrator's
planning overhead. Start small on a new kind of objective — the cheapest way to
learn that an objective was ambiguous is a small budget.

## While it runs

- `oneshot_compute_status` — progress and budget consumed. Free.
- `oneshot_compute_tasks` — what was planned and what executed. Free. Read this
  before concluding a goal is stuck; a long-running task looks identical to a
  hung one from the status endpoint alone.
- `oneshot_compute_respond` — answer a human-in-the-loop task. The goal blocks
  until you do, so check for pending questions whenever progress stalls.
- `oneshot_compute_pause` / `oneshot_compute_resume` — hold and continue a
  recurring goal without losing its plan. Free. Only goals created with a
  `schedule` are recurring and can be paused/resumed — a one-shot goal returns
  an error. Use pause instead of cancelling when a goal needs a second look, is
  spending faster than expected, or seems to be drifting off objective —
  pausing costs nothing and the work already done is not lost, unlike a cancel.
- `oneshot_compute_fund` — top up a recurring goal's budget when it is running
  low or has hit its cap. Also recurring-goal only. Paid: quotes the top-up
  amount before charging, and is rejected if it would exceed the
  per-transaction cap. Confirm the amount with the developer first, same as
  any other paid call.
- `oneshot_compute_cancel` — stop and refund the remaining budget. Free, and the
  right move once the objective itself turns out to be wrong (not just paused
  or under-funded) — an unspent budget is recoverable; a spent one is not.

## Reporting back

`oneshot_return_on_spend_by_goal` breaks down return on compute spend per goal, and
`oneshot_receipts_list` itemizes every call the orchestrator made. When a goal
costs more than expected, that list shows which step did it — read it before
raising the budget on the next run.
