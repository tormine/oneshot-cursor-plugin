---
name: oneshot-lead-enrichment
description: Turn a thin list of names, domains, or emails into complete records with OneShot enrichment tools. Use when asked to enrich, clean, dedupe, or fill gaps in a lead list, CRM export, or signup table.
---

# Lead enrichment with OneShot

Enrichment is priced per record, so the cost is set by how many records you send
and how many tools you run on each. Decide both before the first call.

## Start with the gaps, not the tools

Read the input file first and count what is actually missing. A list of 400 rows
where 380 already have a verified email is a 20-record job, not a 400-record one.
Report that count to the developer with the implied spend before you start.

## Routing

| Input | Tool | Returns |
|---|---|---|
| LinkedIn URL or email | `oneshot_person_profile` | Title, company, location, socials |
| Name + company domain | `oneshot_person_email` | Best-guess address with confidence |
| Any email | `oneshot_person_email_status` | Deliverability |
| Domain, name, LinkedIn, ticker | `oneshot_company_profile` | Size, industry, funding, location |
| Business name + address | `oneshot_business_resolve` | Domain, phone, open/closed, confidence |

For depth beyond the record — what someone writes about, who they talk to — use
the person intelligence tools one at a time (`oneshot_person_social_accounts`,
`oneshot_person_interests`, `oneshot_person_followers`), not the full
`oneshot_person_dossier` chain, unless the developer asked for a dossier.

## Running a batch

1. Dedupe **people** on normalized email, or on name + company domain when the
   address is what you are looking up. Never dedupe a person list on domain alone —
   five people at `acme.com` are five records, and collapsing them to one silently
   drops four leads before you ever pay to enrich them. Domain-only dedupe is for
   **company** rows.
2. Run **one** record end to end and show the developer the shape of the result.
   A field mapping that is wrong on record 1 is wrong on all 400.
3. `oneshot_budget_status`, then batch the rest.
4. Write results incrementally to the output file. A crash at record 300 must not
   throw away 300 paid lookups — that is money spent twice.
5. Record which tool produced each field. When a value is later found wrong, you
   need to know which vendor to distrust.

## Failure handling

A provider returning nothing for a record still costs. Do not retry a
zero-result lookup with the same inputs — it will return the same nothing. Try a
different tool (a `oneshot_person_email` miss sometimes resolves through
`oneshot_person_profile` on the LinkedIn URL) or mark the record unresolved and
move on.

If several records in a row come back empty, stop the batch and check
`oneshot_spend_breakdown`. A vendor outage burns the whole budget on empty
results, and it looks exactly like a list of bad inputs.
