<p align="center">
  <img alt="Event Management: the public event site, the team's app and the door check-in app" src=".github/assets/hero.png">
</p>

<h3 align="center">Event Management</h3>

<p align="center">
  Open-source event management: registration, tickets, agenda, speakers,
  sponsors and check-in for one event.
  <br/>
  An open alternative to <b>Eventbrite</b> and <b>Cvent</b>.
</p>

<p align="center">
  <a href="#whats-in-it">Features</a> ·
  <a href="#install-it-in-your-own-workspace">Install</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#local-development">Development</a> ·
  <a href="DESIGN.md">Design</a> ·
  <a href="https://developers.zite.com">Zite docs</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-1b1814"></a>
  <a href="https://github.com/zite/event-management/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/zite/event-management?color=bf3b16"></a>
  <a href="https://www.npmjs.com/package/zitejs"><img alt="Built on Zite" src="https://img.shields.io/badge/built%20on-Zite-1d7448"></a>
</p>

---

## What this is

An open-source alternative to Eventbrite and Cvent for running one event end to
end: a public event site with registration, a speaker and sponsor portal, a
check-in app for the door, and the team's planning tools, all on one database.

This is a **Zite solution**, meaning a workspace you install into your own
[Zite](https://zite.com) account and then edit. Zite provides the Postgres
database, the runtime for server functions and automations, auth, email and
hosting. Everything above that is the ~31,000 lines of TypeScript in this
repository.

Three apps and one automation share one database:

| App | Directory | Who uses it | Access |
| --- | --- | --- | --- |
| **Event Site** | `apps/event-site` | The public, attendees, speakers, sponsor contacts | External: public pages, plus a magic-link portal |
| **Event Management** | `apps/event-management` | The event team | Internal (organization members) |
| **Check-in** | `apps/check-in` | Door staff on a phone or tablet | Internal (organization members) |
| **send-reminders** | `automations/send-reminders` | Nobody: it runs on a schedule and emails attendees | Automation |

**The template is the event:** a team installs it once per event. A fresh
install opens empty. The first time someone opens Event Management, it offers to
load a demo event or start from scratch. The demo is **Fieldwork 2027**, a
fictional two-day product summit in Portland with 26 sessions, 9 speakers, 7
sponsors and 65 attendees. Every seeded address uses a reserved `.example`
domain, so nothing in the demo can receive real email.

<p align="center">
  <img alt="The Event Management overview: ticket sales, registrations over time and what needs attention" src=".github/assets/admin-overview.png">
</p>

---

## What's in it

- **Registration**: ticket types with prices, capacity and sales windows,
  hidden tickets unlocked by promo codes, discounts, and an automatic waitlist
  that promotes the next person when someone cancels.

  <img alt="The Event Site home page for the demo event" src=".github/assets/site-home.png">

  <img alt="Registration on the Event Site: choosing a ticket" src=".github/assets/site-register.png">
- **Tickets**: a confirmation code and QR code for every attendee, a ticket
  page with a calendar file, self-service cancellation, and emails for
  confirmation, waitlist, promotion, cancellation and reminders.

  <img alt="An attendee's ticket page, with the QR code and confirmation code" src=".github/assets/site-ticket.png">
- **Agenda**: rooms, tracks and sessions on a schedule grid with room and
  speaker conflict warnings; drafts stay off the public site.

  <img alt="The agenda schedule grid in Event Management" src=".github/assets/admin-agenda.png">
- **Speakers and sponsors**: profiles, travel, AV needs and slides; a sponsor
  pipeline board, sponsorship packages with an inquiry form, and booth staff
  passes. Speakers and sponsor contacts manage their own details in the portal.

  <img alt="The sponsor pipeline board in Event Management" src=".github/assets/admin-sponsors.png">
- **At the door**: QR scanning, search, walk-ins and a live arrivals counter.

  <img alt="The Check-in app at the door, in its dark theme" src=".github/assets/checkin-door.png">
- **Behind the scenes**: an overview of sales and what needs attention,
  messages to any audience, tasks, budget and post-event feedback with
  AI-tagged themes.

Automatic reminders come from the `send-reminders` automation. It runs daily at
9:00 in the event's time zone and only sends two days before the event and on
the morning it starts. Staff can also send them at any time with **Send reminder
now** on the Messages page.

**Payments are recorded rather than taken.** A paid ticket stores its amount due
and an `Unpaid` status, and staff mark it paid. `packages/shared/server/registration.ts`
marks the one place a checkout step goes, which is where Stripe or another
payment provider would plug in.

---

## Install it in your own workspace

**From the marketplace.** Start it from
[zite.com/marketplace/event-management](https://www.zite.com/marketplace/event-management).
It is the same code, and the listing has a read-only demo. An agent connected to
the Zite MCP can do the same with `use_solution` and the slug `event-management`.

**From this repo, with an agent.** Zite apps are built by pointing a coding agent
at the platform over MCP, and installing one from GitHub works the same way.

**1. Connect the Zite MCP server to your agent.**

```bash
claude mcp add --transport http zite https://mcp.zite.com/mcp
```

(Cursor, VS Code and any other MCP client work the same way. See
[the Zite quickstart](https://developers.zite.com/quickstart).)

**2. Give it this prompt.**

> Install https://github.com/zite/event-management into a new Zite workspace.
>
> 1. `create_workspace` named "Event Management", then `create_sandbox` on it.
> 2. Read `zite.schema.json` from the repo and create all 11 tables with
>    `create_table`, passing each field's `definition` (`name`, `type`,
>    `template`, and `aiGeneration` on Feedback → Theme) straight through. Keep
>    the first field first: it is the primary field. **Skip every
>    `linked_record` field** on this pass, because a relation needs its target
>    table to exist first. Keep a map from each table id in the file to the new
>    id `create_table` returns.
> 3. Second pass: add the 8 `linked_record` fields whose template has
>    `"isInverse": false` with `create_field`, on their own table, translating
>    `template.tableId` through your map. Do not create the `isInverse: true`
>    fields: Zite creates each inverse with the right name. Finish both passes
>    before creating any app: `create_app` and `check_app` refresh
>    `zite.schema.json` from the live database.
> 4. `create_app` "Event Site" (external), "Event Management" (internal) and
>    "Check-in" (internal), and `create_automation` "send-reminders". Use those
>    names exactly: they produce `apps/event-site`, `apps/event-management`,
>    `apps/check-in` and `automations/send-reminders`, which is what this repo
>    uses.
> 5. Copy the repo's files over `/workspace`. In every `apps/*/zite.config.json`
>    and `automations/*/zite.config.json`, keep the `id` the tool wrote and take
>    everything else from the repo. In the root `zite.config.json`, keep the
>    sandbox's `project` and `runtime` and add the repo's `integrations` (the
>    email integration).
> 6. `npm install --ignore-scripts --no-audit --no-fund`.
> 7. `check_app`, `commit`, then `publish_app` all three apps and the
>    `send-reminders` automation.
>
> Before committing, compare the table and field `sdkName`s in the regenerated
> `zite.schema.json` against the ones in git. Server functions join link tables
> by name (`"AttendeesTicketTypes"`, `"SessionsSpeakers"`), so a mismatched
> sdkName is a runtime error that no type-check will catch.

**3. Open Event Management.** It offers to load the Fieldwork 2027 demo or start
from scratch. The demo is the quickest way to see every screen with data in it.
Then open the Event Site to see the public side, and Check-in on a phone.

<details>
<summary><b>Then make it yours</b></summary>

<br/>

Each of these is a prompt you can give the same agent.

1. **Set your event details.** "Update `packages/shared/event.ts` with our event:
   name, short name, two-letter monogram, confirmation code prefix, tagline,
   description, start and end times with the venue's UTC offset, time zone,
   doors-open time, the venue, the organizer, and our FAQ. Ask me for anything
   you don't know. Then update the email `fromName` in each app's and the
   automation's `zite.config.json`, and the `seoSettings` titles in each app's, to
   match."
2. **Set up your tickets.** "Ask me what we sell (names, prices, quantities,
   sales windows, and which tickets are hidden behind a promo code), then replace
   the demo ticket types and promo codes with ours. Keep a hidden free ticket for
   speakers and sponsor staff."
3. **Build your agenda.** "Replace the demo rooms, tracks and sessions with ours,
   and keep sessions as Draft until I say they're ready to publish."
4. **Set your sponsorship packages.** "Update `EVENT.sponsorship` in
   `packages/shared/event.ts` with our tiers, prices, spots, booth passes and
   benefits. If a tier name changes, add it to the Tier options on the Sponsors
   table too."
5. **Invite your speakers and sponsors.** Add them in Event Management and send
   each one their portal invite from there.
6. **Clear the demo data.** "Remove the demo attendees, speakers, sponsors,
   sessions, rooms, tasks, budget lines, messages and feedback, keeping every
   table and field." There is no undo, and the app does not re-seed by itself.

Look and feel lives in `packages/shared/styles/tokens.css` and
`packages/shared/tailwind-preset.ts`. Read [DESIGN.md](DESIGN.md) first.

</details>

---

## How it works

A Zite workspace is **one database with one or more apps on top of it**. Each app
is a TanStack Start app. The split that matters:

| Part | Where it runs |
| --- | --- |
| `apps/*/src/routes/` | File routes. `__root.tsx` is the document shell and `_app.tsx` the layout. Every layout is `ssr: 'data-only'`: loaders fetch on the server, and pages render in the browser. |
| `apps/*/src/features/`, `src/components/` | The React components those routes render, with each feature's `queries.ts`. |
| `apps/*/src/functions/*.functions.ts` | Server functions, on Zite's runtime. `signedInFn` from `zitejs/start` for signed-in callers, `publicFn` for the Event Site's public pages, each with a `.validator(zodSchema)`. |
| `packages/shared/server/` | Server-only helpers the functions and the automation import: registration, email, readers, portal, reminders, demo data. |
| `automations/send-reminders/` | A scheduled automation, on Zite's runtime. |
| `packages/shared` (the rest) | The event config, formatting and the UI kit, imported by all three apps as TypeScript source. |
| `.zite/`, `apps/*/.zite/`, `src/routeTree.gen.ts` | Generated: the typed database client (`zitejs/db`), integrations, the Start instance and the route tree. Never edited by hand. |

The browser never touches the database. Pages read through TanStack Query
`queryOptions` that route loaders prefetch, and call server functions; server
functions reach the database through `import { zite } from 'zitejs/db'`. 63
server functions: 43 in Event Management, 13 on the Event Site (7 of them
public) and 7 in Check-in.

```
apps/event-site                public site and portal (external)
  src/routes/                  11 pages: home, agenda, speakers, a speaker, sponsors,
                               sponsorship, venue, FAQ, register, a ticket, the portal
  src/functions/               13 server functions
apps/event-management          the team's app (internal)
  src/routes/                  12 pages: overview, attendees, an attendee, tickets, agenda,
                               speakers, a speaker, sponsors, a sponsor, messages,
                               planning (tasks and budget), feedback
  src/functions/               43 server functions
apps/check-in                  the door app (internal)
  src/routes/                  1 page: the door
  src/functions/               7 server functions
automations/send-reminders     daily reminder emails
packages/shared                used by all three apps
  event.ts                     the event itself (edit this)
  ui/                          the design system: TicketStub, CapacityMeter, Countdown...
  server/                      registration, email, readers, portal, reminders, demo data
  styles/tokens.css            colour, type and motion tokens
packages/components            the Zite scaffold's shadcn/ui kit (not used by the apps)
zite.schema.json               11 tables, 115 fields
DESIGN.md                      design brief and code patterns
```

The data model, with arrows pointing from the table that holds the link:

```
Attendees ──> Ticket Types <── Promo Codes      (a code opens chosen tickets)
    │    └──> Promo Codes
    └──────> Sponsors                           (booth staff)
Feedback ──> Attendees
         └─> Sessions ──> Rooms
                     └──> Speakers (many)
Tasks (owner is a workspace user) · Budget Items · Messages
```

### Decisions worth knowing before extending it

**The event lives in code; the ticketing lives in the database.**
`packages/shared/event.ts` holds the event's name, tagline, dates, time zone,
venue, travel notes, sponsorship packages and FAQ. They change once, at setup,
and every app and email reads the same file. Ticket prices, capacity and sales
windows live in the Ticket Types table, because staff change them during the
event cycle.

**Capacity is counted, never stored.** A ticket's `Quantity` counts
**Confirmed** attendees. When it is full, new registrations are **Waitlisted**.
Cancelling a confirmed attendee promotes the oldest waitlisted attendee on that
ticket and emails them. Sold, waitlisted and checked-in totals are computed in
SQL from the attendee rows on every read.

**Every server function declares its input with `.validator(schema)`,** and
the runtime checks it before the handler runs. Functions that write or send
also parse it again with `parseInput` (`server/ops-input.ts`, `site-input.ts`,
`checkin-input.ts`). They import the `zod/v3` API of the installed zod 4; match
that when you add one.

**Every attendee write goes through one file.** `server/registration.ts` creates,
cancels and promotes attendees for all three apps: online registration, walk-ins
at the door and staff adds. That is where capacity, the sales window, promo codes
and the confirmation code are enforced, and where the checkout step goes.

**Sales windows and promo codes.** A ticket sells between `Sales Start` and
`Sales End` (empty means open). `Hidden` tickets sell only with a promo code
linked to them. A promo code takes `Discount Percent` off the price, its
`Max Uses` counts non-cancelled attendees, and it applies only to the tickets
linked to it (none linked means any public ticket).

**Payments are recorded, not taken.** Paid tickets record `Amount Due` and
`Payment Status = Unpaid`; free or fully discounted ones are `Free`.

**The portal has no roles.** What a signed-in person sees on the Event Site is
decided by their email alone: a matching Speaker row, a matching attendee, or a
sponsor whose `Contact Email` matches and whose status the team has moved to
Committed or Paid. A website sponsorship inquiry creates a Prospect under
whatever email the visitor typed, so only the team's move proves the person is the
real contact. Platform roles are optional per organization, so the portal never
depends on them.

**Seeded people never get mail.** `server/email.ts` refuses reserved domains
(`example.com`, `*.example`, `*.test`, `*.invalid`), and the demo uses only
those. Every email goes through that file.

**Relations are linked records.** Ticket type, promo code, sponsor, room,
speakers and feedback are `linked_record` fields. Server functions write them through
the table client as id arrays, and read them in SQL through join tables named
after both tables (`"AttendeesTicketTypes"`, `"SessionsSpeakers"`). See
`server/readers.ts`.

**Reminders are an automation.** `automations/send-reminders` runs daily at 9:00
in the event's time zone and only sends two days before and on the event day.
It and the **Send reminder now** button share `server/reminders.ts`. Each
attendee is stamped when reminded, so nobody gets the same reminder twice.

**Check-in is a separate app on purpose.** Door staff get one dark,
large-type surface that answers green, amber or red, and none of the planning
screens. Walk-ins go through the same registration code as the Event Site.

---

## Local development

```bash
npm install
npm run check   # route tree, type-check and loader rules, all three apps and the automation
npm run build   # vite build of every app and the automation
```

Both run offline, and CI runs the same two after `npm ci`.

There is no local runtime or database mode. Server functions and the automation
execute on Zite's runtime against a workspace database, so development happens
against a real workspace: install the template (above), then edit in a Zite
sandbox over MCP (or in the Zite editor), `check_app`, `commit` and
`publish_app`.

---

## Tech stack

React 19 · TanStack Start, Router and Query · TypeScript · Vite · Tailwind CSS 3 ·
Radix · Framer Motion · Recharts · dnd-kit · [Phosphor](https://phosphoricons.com)
icons · qrcode.react, react-webcam and `barcode-detector` for tickets and
scanning · sonner · zod 4 · [zitejs](https://www.npmjs.com/package/zitejs)
(database, server functions, automations, auth, email, AI fields).

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md), and
read [DESIGN.md](DESIGN.md) before changing UI. Anything security-related goes to
[SECURITY.md](SECURITY.md) instead of a public issue.

## License

MIT. See [LICENSE](LICENSE). Third-party notices in [NOTICE](NOTICE).
