---
name: oneshot-outreach
description: Run a cold outreach sequence with OneShot — find the right people, verify their addresses, send from a warmed domain, and read the replies. Use when asked to contact prospects, run a campaign, or follow up with a list.
---

# Outreach with OneShot

Outreach is the most expensive thing to get wrong here. A bad list burns money on
sends that bounce, and bounces cost the developer's sending domain the reputation
that makes every later send land.

## Before you start

1. `oneshot_list_domains` — which domains can send, and how warm each one is. A
   domain still warming has a low daily limit; exceeding it is how domains get
   blocked.

   **Every agent sends from a domain it owns.** There is no shared fallback
   sender — `oneshotagent.com` is OneShot's own domain and no agent can send from
   it; the API rejects any address on a domain the caller does not own with
   `domain_not_owned`.

   So if `oneshot_list_domains` comes back empty, outreach cannot start. Stop and
   tell the developer they need to register a sending domain first — passing a new
   `from_domain` provisions and registers one. Do not guess at an address.
2. `oneshot_budget_status` — outreach fans out over a list, so know the remaining
   daily budget before the first call, and divide it by the list size.
3. Confirm the list, the message, and the sending address with the developer.
   Never send to addresses you discovered without showing them first.

## The sequence

### 1. Build the list

Corporate roles → `oneshot_person_find` (job titles, companies, location).
Local businesses → `oneshot_business_find`, then `oneshot_business_resolve` for the
domain. Government buyers → `oneshot_record_solicitations_find`, which returns the
contracting officer's published name and email directly, so no discovery step is
needed.

### 2. Get addresses

`oneshot_person_email` when you have a name and a company domain.
`oneshot_person_profile` when you have a LinkedIn URL — it returns the address
along with the context worth personalizing on.

### 3. Verify before sending

`oneshot_person_email_status` on every address that came from a tool rather than from the
developer. Drop anything that does not verify. This step is cheaper than the
bounce it prevents.

### 4. Personalize

One `oneshot_person_posts` or `oneshot_person_articles` call per prospect gives
you a real reason for the email. Skip this and you are sending a template — which
is exactly what a warmed domain is wasted on.

### 5. Send

```
oneshot_email:
  to: "verified@address.com"
  subject: "..."
  body: "<p>HTML body</p>"
  from_name: "Jane Doe"        # optional display name
  from_mailbox: "jane"         # optional; one of the domain's addresses, defaults to its main one
  from_domain: "acme.com"      # a domain THIS agent owns; omit to rotate the pool
```

Omitting both `from_domain` and `from_mailbox` is the good default: the server
rotates across the agent's warmed domains and returns the address it picked.
Pinning either one bypasses that rotation, so pin only when the thread or the
campaign needs a specific address.

A domain sends only from the addresses bought with it (`addresses[]` in
`oneshot_list_domains`). Another address returns `confirmation_required` with the
setup quote that adds it, and nothing is sent: show that quote to the developer,
who buys it. Prefer an address the domain already has.

### 6. Read replies

`oneshot_inbox_list` and `oneshot_inbox_get` are free. Poll them rather than
asking the developer whether anyone replied.

## Batching

Send one message first and show the developer the result before sending the rest.
State the count and the implied spend before the batch.

Approval of that first send does not authorize the rest. Before continuing, show
the developer the full recipient list and the exact template, and get explicit
approval for the batch as a batch. Any message whose body differs materially from
the approved template is a new approval, not a continuation of that one — a
personalized line is fine; a different offer, claim, or call to action is not.

Stop the moment `budget_exceeded` appears — do not retry the remaining sends.

## Measuring it

`oneshot_tag_receipt_value` marks a receipt with the value the send generated, and
`oneshot_return_on_spend` reports return on compute spend across the campaign. Both are free,
and they are the only way the next campaign gets a better list than this one.
