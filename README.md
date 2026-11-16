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
database, the endpoint runtime, auth, email and hosting. Everything above that is
the ~25,000 lines of TypeScript in this repository.

Three apps share one database:

| App | Directory | Who uses it | Access |
| --- | --- | --- | --- |
| **Event Site** | `apps/event-site` | The public, attendees, speakers, sponsor contacts | External: public pages, plus a magic-link portal |
| **Event Management** | `apps/event-management` | The event team | Internal (organization members) |
| **Check-in** | `apps/check-in` | Door staff on a phone or tablet | Internal (organization members) |

**The template is the event:** a team installs it once per event. A fresh
install opens empty. The first time someone opens Event Management, it offers to
load a demo event or start from scratch. The demo is **Fieldwork 2027**, a
fictional two-day product summit in Portland with 26 sessions, 9 speakers, 7
sponsors and 60 attendees. Every seeded address uses a reserved `.example`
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

Automatic reminders (two days before and on the morning of the event) use scheduled
tasks, which need a Zite plan that includes them; on other plans, staff send
them with **Send reminder now** on the Messages page.

**Payments are recorded rather than taken.** A paid ticket stores its amount due
and an `Unpaid` status, and staff mark it paid. `packages/shared/server/registration.ts`
marks the one place a checkout step goes, which is where Stripe or another
payment provider would plug in.

---

## Install it in your own workspace

Zite apps are built by pointing a coding agent at the platform over MCP, and
installing one works the same way.

**1. Connect the Zite MCP server to your agent.**

```bash
claude mcp add --transport http zite https://mcp.zite.com/mcp
```

(Cursor, VS Code and any other MCP client work the same way. See
[the Zite quickstart](https://developers.zite.com/quickstart).)

**2. Give it this prompt.**

> Install https://github.com/zite/event-management into a new Zite workspace.
>
> 1. Read `zite.schema.json` from this repo and create the database from it
>    **before** any app exists, because `create_app` and `check_app` refresh that
>    file from the live database and would otherwise blank it. Two passes:
>    1. `create_workspace` named "Event Management" with all 11 tables and every
>       field **except** the `linked_record` ones, passing each field's
>       `definition` (`name`, `type`, `template`, and `aiGeneration` on
>       Feedback → Theme) straight through. Keep the first field first: it is
>       the primary field.
>    2. `create_field` for the 8 `linked_record` fields with `"isInverse": false`,
>       on their own table, pointing at the target table's new id (the
>       `tableId` values in the file belong to another workspace). The platform
>       creates the inverse side with the right name.
> 2. `create_sandbox` on the workspace, then `create_app` "Event Site"
>    (external), "Event Management" (internal) and "Check-in" (internal). Use
>    those names exactly: the directory is derived from the name, and these
>    produce `apps/event-site`, `apps/event-management` and `apps/check-in`.
> 3. In the sandbox, fetch this repo and copy its files over `/workspace`,
>    replacing the scaffolded apps. For the root `zite.config.json`, keep the
>    sandbox's `project` block (it holds the workspace id) and take this repo's
>    `integrations` block.
> 4. Run `npm install`, so the workspace packages are linked and `@project/shared`
>    resolves, then `npx --no-install zitejs generate`.
> 5. `check_app`, `commit`, then `publish_app` for all three apps.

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
   you don't know. Then update the email `fromName` and the `seoSettings` titles in
   each app's `zite.config.json` to match."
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

A Zite workspace is **one database with one or more apps on top of it**. The split
that matters:

| Part | Where it runs |
| --- | --- |
| `apps/*/src/` minus `api/` | The browser. A normal Vite + React SPA. |
| `apps/*/src/api/*.ts` | Zite's endpoint runtime, server-side. One file = one endpoint. |
| `packages/shared` | Imported by both. No build step; consumed as TypeScript source. |
| `.zite/`, `apps/*/.zite/` | Generated clients: typed DB access and a typed caller. Never edited by hand. |

The frontend never touches the database. It calls endpoints through a generated
typed client (`import { register } from 'zitejs/api'`), and endpoints reach the
database through another (`import { zite } from 'zitejs/db'`).

```
apps/event-site         public site and portal     13 endpoints
apps/event-management   the team's app             43 endpoints
apps/check-in           the door app                7 endpoints
packages/shared         used by all three apps
  event.ts              the event itself (edit this)
  ui/                   the design system: TicketStub, CapacityMeter, Countdown...
  server/               registration, email, readers, portal, demo data
  styles/tokens.css     colour, type and motion tokens
packages/components     the Zite scaffold's shadcn/ui kit (not used by the apps)
zite.schema.json        11 tables, 115 fields
DESIGN.md               design brief and code patterns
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
speakers and feedback are `linked_record` fields. Endpoints write them through
the table client as id arrays, and read them in SQL through join tables named
after both tables (`"AttendeesTicketTypes"`, `"SessionsSpeakers"`). See
`server/readers.ts`.

**Reminders are a scheduled endpoint.** `sendReminders` runs daily at 9:00 in the
event's time zone and only sends two days before and on the event day. Each
attendee is stamped when reminded, so nobody gets the same reminder twice.

**Check-in is a separate app on purpose.** Door staff get one dark,
large-type surface that answers green, amber or red, and none of the planning
screens. Walk-ins go through the same registration code as the Event Site.

---

## Local development

```bash
npm install
cp .env.example .env.local   # then put your own workspace id in it
npm run dev                  # Event Management
npm run dev:site             # Event Site
npm run dev:check-in         # Check-in
```

**What works offline:** the whole frontend, `tsc`, endpoint bundling and
`vite build`. Editing a component hot-reloads.

**What does not:** the endpoints in `src/api/` execute on Zite's runtime against
your workspace database, not on your machine. The dev server serves the UI, but
every endpoint call goes out to your workspace and needs a session for that
organization. There is no local database mode yet. The caller also addresses
each app by its id, read from `id` in `apps/<dir>/zite.config.json`. This repo
ships without ids, so copy each app's `id` from your workspace's sandbox into
your local copy, and leave it out of commits.

Run `npm run generate` after adding, renaming or deleting an endpoint.

```bash
npm run typecheck   # zitejs check: tsc + endpoint bundling + vite build, all three apps
```

> **Note.** `zitejs check` reads the endpoint bundler's output through a 1 MB
> stdout buffer, and Event Management's output is already about 0.8 MB. If check
> ever prints `bundle endpoints ✗` with no error, that is the buffer, not your
> code. `node .github/scripts/check-endpoint-bundles.mjs` bundles to a file
> instead and prints real `endpointErrors`; it is what CI runs.

---

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS 3 · TanStack Query · React Router ·
Framer Motion · Recharts · [Phosphor](https://phosphoricons.com) icons ·
qrcode.react and `barcode-detector` for tickets and scanning · zod ·
[zitejs](https://www.npmjs.com/package/zitejs) (database, endpoints, auth, email,
schedules, uploads, AI fields).

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md), and
read [DESIGN.md](DESIGN.md) before changing UI. Anything security-related goes to
[SECURITY.md](SECURITY.md) instead of a public issue.

## License

MIT. See [LICENSE](LICENSE). Third-party notices in [NOTICE](NOTICE).
