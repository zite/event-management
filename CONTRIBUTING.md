# Contributing

Thanks for taking the time. This is a **Zite solution** (a database, 3 apps and an automation), so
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

Server functions and the automation run on Zite's runtime, not on your machine,
so you need a workspace of your own before the apps will load data. Install the
template into one by following
[Install it in your own workspace](README.md#install-it-in-your-own-workspace).
It takes a few minutes. The workspace starts empty; the first time you open the
Event Management app it offers to load the demo event or start from scratch.

Make your changes in a Zite sandbox on that workspace, over MCP or in the Zite
editor, then `check_app`, `commit` and `publish_app`. There is no local runtime
or database mode, so a change only takes effect once it is committed to your
workspace. To bring it back here, copy the files into your clone and open a pull
request.

## Before you open a pull request

```bash
npm install
npm run check   # route tree, type-check and loader rules, all three apps and the automation
npm run build   # vite build of every app and the automation
```

These are what CI runs.

**A clean type-check is not proof.** SQL identifier mistakes and bad joins only
surface at runtime, because `zite.sql()` takes strings. Exercise the server functions you
touched against a real workspace and check the logs before calling it done.

## House rules for the code

These are load-bearing. See
[Decisions worth knowing](README.md#decisions-worth-knowing-before-extending-it)
for the why.

- **Never trust an id for who is acting.** Server functions resolve the person from the
  session (`context.user`), never from an id or email in the request. On the
  Event Site that email is the whole permission model: `server/portal.ts` decides
  what a signed-in person may see from it.
- **Declare every input.** Each server function takes a `.validator(schema)`.
  Functions that write or send also call `parseInput` from
  `server/ops-input.ts`, `site-input.ts` or `checkin-input.ts`.
- **Recompute, don't store.** Tickets sold, the waitlist, promo code uses and
  remaining capacity are counted in SQL from the attendee rows every time. Do not
  add a counter column; it drifts the first time two people register at once.
- **One path per write.** Every attendee create, cancel and promote goes through
  `server/registration.ts`, and every email through `server/email.ts`, which
  refuses reserved demo domains. A new server function that inserts attendees directly
  skips the waitlist, the confirmation code and the email.
- **Links are linked records.** Relations (ticket type, promo code, sponsor, room,
  speakers, feedback) are `linked_record` fields. Write them through the table
  client as id arrays (`ticketType: [id]`). In `zite.sql()` they are join tables
  named after both tables, such as `"AttendeesTicketTypes"` with `"attendeesId"`
  and `"ticketTypesId"`; see `server/readers.ts`.
- **SQL uses SDK names, double-quoted, with values in `params`.** Read rows
  through the coercions in `server/sql.ts`: aggregates arrive as strings, and an
  empty field can be `''` or `NULL`.
- **zod is zod 4, used through its `zod/v3` API.** The root `package.json` pins
  one copy for every app, the automation and `packages/shared`. Import from
  `'zod/v3'` like the code around you.
- **Write in small batches.** Bulk creates go 50 to 100 records per call and parallel
  updates 8 at a time (`server/seed.ts`, `server/reminders.ts`). The live database
  rejects larger bursts.
- **Match the surrounding style.** No formatter is enforced; the existing code
  and [DESIGN.md](DESIGN.md) are the spec.

## Licence

By contributing you agree your work is licensed under the [MIT Licence](LICENSE).
