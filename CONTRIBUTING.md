# Contributing

Thanks for taking the time. This is a **Zite solution** (a database plus 3 apps), so
contributing to it is a little different from a library, and mostly easier.

## What we're looking for

- **Bug fixes**, especially in registration, the waitlist, promo codes and
  check-in, where a wrong answer reaches a real attendee.
- **Payments.** A Stripe checkout at the marked place in
  `packages/shared/server/registration.ts`, kept optional so free events still
  work without it.
- **Agenda, reports and filters.** Additive work that fits the existing shapes.
- **Accessibility and keyboard** fixes. These tools are meant to be usable
  without a mouse; anywhere they are not is a bug.
- **Copy and clarity.** This template is read by people who just installed it. If
  a label or empty state confused you, it will confuse them.

Please open an issue before a large change, so we can agree the shape first.

## Getting a workspace to develop against

Endpoints in `src/api/` run on Zite's runtime, not on your machine, so you need a
workspace of your own before the apps will load data. Install the template into one
by following [Install it in your own workspace](README.md#install-it-in-your-own-workspace).
It takes a few minutes. The workspace starts empty; the first time you open the
Event Management app it offers to load the demo event or start from scratch.

Then:

```bash
npm install
cp .env.example .env.local   # put your workspace id in ZITE_BASE_ID
npm run dev                  # Event Management; dev:site and dev:check-in for the others
```

Local endpoint calls also need each app's id, which this repo does not ship. See
[Local development](README.md#local-development).

The frontend hot-reloads locally. **Endpoint changes only take effect once they are
deployed to your workspace.** Edit them in a Zite sandbox and `commit`, or push and
pull them in. This catches everyone once.

## Before you open a pull request

```bash
npm run generate    # only if you added, renamed or deleted an endpoint
npm run typecheck   # zitejs check: tsc + endpoint bundling + vite build, all three apps
```

If `zitejs check` ever prints `bundle endpoints ✗` with no error, that is a 1 MB
stdout buffer in the checker, not your change (the admin app's bundle output is
already about 0.8 MB). Bundle to a file to see real endpoint errors:

```bash
node .github/scripts/check-endpoint-bundles.mjs   # what CI runs, all three apps
```

**A clean type-check is not proof.** SQL identifier mistakes and bad joins only
surface at runtime, because `zite.sql()` takes strings. Exercise the endpoints you
touched against a real workspace and check the logs before calling it done.

## House rules for the code

These are load-bearing. See
[Decisions worth knowing](README.md#decisions-worth-knowing-before-extending-it)
for the why.

- **Never trust an id for who is acting.** Endpoints resolve the person from the
  session (`context.user`), never from an id or email in the request. On the
  Event Site that email is the whole permission model: `server/portal.ts` decides
  what a signed-in person may see from it.
- **Re-validate input on the server.** Zite does not enforce an endpoint's
  `inputSchema`. Endpoints that write or send call `parseInput` from
  `server/ops-input.ts`, `site-input.ts` or `checkin-input.ts`.
- **Recompute, don't store.** Tickets sold, the waitlist, promo code uses and
  remaining capacity are counted in SQL from the attendee rows every time. Do not
  add a counter column; it drifts the first time two people register at once.
- **One path per write.** Every attendee create, cancel and promote goes through
  `server/registration.ts`, and every email through `server/email.ts`, which
  refuses reserved demo domains. A new endpoint that inserts attendees directly
  skips the waitlist, the confirmation code and the email.
- **Links are linked records.** Relations (ticket type, promo code, sponsor, room,
  speakers, feedback) are `linked_record` fields. Write them through the table
  client as id arrays (`ticketType: [id]`). In `zite.sql()` they are join tables
  named after both tables, such as `"AttendeesTicketTypes"` with `"attendeesId"`
  and `"ticketTypesId"`; see `server/readers.ts`.
- **SQL uses SDK names, double-quoted, with values in `params`.** Read rows
  through the coercions in `server/sql.ts`: aggregates arrive as strings, and an
  empty field can be `''` or `NULL`.
- **`zod` in `packages/shared` is the apps' zod 3.** All three apps pin the same
  version and npm hoists one copy. Upgrade it in all three at once or not at all.
- **Write in small batches.** Bulk creates go 50 to 100 records per call and parallel
  updates 8 at a time (`server/seed.ts`, `sendReminders.ts`). The live database
  rejects larger bursts.
- **Match the surrounding style.** No formatter is enforced; the existing code
  and [DESIGN.md](DESIGN.md) are the spec.

## Licence

By contributing you agree your work is licensed under the [MIT Licence](LICENSE).
