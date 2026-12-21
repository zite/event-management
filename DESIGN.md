# Event Management: product & design brief

A complete platform for running **one** event: a conference, summit, festival or
meetup. It sells and gives out tickets, publishes the agenda, gives speakers and
sponsors their own portal, checks people in at the door, and runs the planning
behind it (tasks, budget, messages, feedback). The template *is* the event: a
team installs it once per event.

Read this fully before writing UI. Treat it as the source of truth.

Three apps share one database:

| App | Dir | Who | Access |
| --- | --- | --- | --- |
| **Event Management** | `apps/event-management` | The event team | Internal |
| **Event Site** | `apps/event-site` | The public, attendees, speakers, sponsor contacts | External (public pages + magic-link portal) |
| **Check-in** | `apps/check-in` | Door staff on a phone or tablet | Internal |

Shared code lives in `packages/shared` (`@project/shared`): the event config,
formatting, the UI kit, and the server logic every app's server functions reuse.

---

## 1. Point of view

1. **The event is the brand.** Every surface carries the event's name, dates
   and countdown. The public site reads like a well-designed conference
   website, not a form.
2. **A ticket is an object.** Confirmations, My Ticket and the attendee sheet
   all show the same ticket stub: perforated edge, QR code, confirmation code
   in mono. People screenshot it; it has to look good.
3. **Capacity is always visible.** Wherever tickets appear, a capacity meter
   shows sold, remaining and the waitlist. Nobody has to do arithmetic.
4. **Calm by default, loud at the door.** Admin is calm and legible. Check-in
   is dark, huge and binary: a full-screen green, amber or red answer.
5. **Every state is designed.** Loading is a skeleton shaped like the content.
   Empty says what the surface is for and offers one next step. Pending shows
   on the control that started it. Errors say what happened and offer a retry.
6. **Motion explains, it doesn't decorate.** Things enter from where they come
   from, lists stagger by 30ms, numbers count up once, layout changes animate.
   Respect `prefers-reduced-motion`.
7. **Legible for a business team.** Business-app density (below), words beside
   glyphs, one primary action per region.

### Never

- No indigo/violet, no blue-grey neutral ground, no gradient KPI cards, no
  emoji, no confetti.
- No Inter, no lucide, no shadcn default look (`bg-muted`,
  `text-muted-foreground`, `rounded-md border shadow-sm`). Do not import from
  `@project/components/*` or `@project/ui`. Use `@project/shared/ui`.
- No left sidebar in the admin. Navigation is a top bar.
- No rainbow. Colour carries meaning (status, track) or is absent. The accent
  appears 2–3 times per screen: the primary button, links, focus, selection.
- No text faded with opacity (`text-ink/50`). Use `text-ink-2` / `text-ink-3`.
- No `*-400` Tailwind shades, no raw Tailwind colour names at all. Tokens only.
- No spinners for page loads. Spinners only inside a pending button.
- No card grid with one or two cards. Few items are an editorial list.
- No monospace except confirmation codes, promo codes and booth numbers.

---

## 2. Vocabulary

| Concept | Word | Notes |
| --- | --- | --- |
| A person coming to the event | **Attendee** | one row per person |
| The act of signing up | **Register** / **Registration** | "Register" on buttons |
| A kind of ticket | **Ticket** | "General Admission", "Workshop Pass" |
| Ticket identifier | **Confirmation code** | `FW-7K3Q9M`, mono |
| No seats left | **Sold out** | then **Join the waitlist** |
| Waiting for a seat | **Waitlisted** | "Move to confirmed" promotes |
| At the door | **Check in** (verb) / **Checked in** (state) | |
| Talk, workshop, keynote | **Session** | in a **Room**, on a **Track** |
| Person giving a session | **Speaker** | statuses Invited / Confirmed / Declined |
| Company paying for presence | **Sponsor** | tiers Platinum / Gold / Silver / Community |
| Email to many people | **Message** | kinds Announcement, Reminder, Feedback Request, invites |
| Planning item | **Task** | |
| Cost line | **Budget line** | Planned vs Actual |
| Post-event response | **Feedback** | rating, recommend score, comments |

Tone: plain, warm, specific. Sentence case ("Add session", not "Add Session").
No "Successfully", no exclamation marks except the attendee's confirmation
("You're in."). Empty states: what this is for + one next step.

---

## 3. Information architecture

### Event Management (internal), top bar 60px

`[event mark] Fieldwork 2027 · May 13–14` · **Overview · Attendees · Tickets ·
Agenda · Speakers · Sponsors · Messages · Planning · Feedback** · countdown pill ·
"View site ↗" · account avatar. Below `lg` the sections collapse into a menu.

File routes: `/overview`, `/attendees`,
`/attendees/:id` (sheet over the list), `/tickets`, `/agenda`,
`/speakers(/:id)`, `/sponsors(/:id)`, `/messages`, `/planning/tasks`,
`/planning/budget`, `/feedback`.

### Event Site (external), router

`/` home · `/agenda` · `/speakers` · `/speakers/:id` · `/sponsors` · `/sponsor` (packages and inquiry) · `/venue` ·
`/faq` · `/register` (ticket → details → done) · `/ticket/:code` (ticket +
cancel + feedback after the event) · `/portal` (sign-in gated: My Ticket,
Speaker Portal, Sponsor Portal by email match).

### Check-in (internal), one surface

Scan (camera) · Search · Result overlay · Walk-in sheet · live counter header.

---

## 4. Density (business-app preset; do not shrink it)

| Token | Size / line | Use |
| --- | --- | --- |
| `text-micro` | 11 / 14, uppercase, semibold, tracking | eyebrows, column headers |
| `text-meta` | 13 / 18 | timestamps, counts, hints |
| `text-ui` | 14 / 20 | tables, menus, controls, chips |
| `text-body` | 15 / 23 | prose, inputs |
| `text-title` | 17 / 24, semibold | card and section titles |
| `font-display text-display-sm` | 24 / 30 | dialog titles, empty-state headlines |
| `font-display text-display` | 32 / 38 | page titles |
| `font-display text-display-lg` | 44 / 48 | hero figures |
| `font-display text-hero` | clamp(52px, 8vw, 112px) | Event Site hero only |

| Metric | Value |
| --- | --- |
| Table row | 48px |
| Button `sm` / `md` / `lg` | 32 / 36 / 44 |
| Input | 40 |
| Icons in rows and buttons | 16–18 |
| Card padding | 20–24 |
| Page gutter | `px-5 sm:px-8`, max width 1240 |

Numbers in tables and stats use `tabular-nums`.

---

## 5. Tokens

All colours are CSS variables holding **raw RGB channels** (see each app's
`src/index.css`), consumed through the shared Tailwind preset
(`packages/shared/tailwind-preset.ts`), so `bg-accent/10` composites.

Surfaces: `bg-paper` (ground, warm) · `bg-card` · `bg-sunken` (wells, table
header) · `bg-hover` · `bg-pressed`.
Lines: `border-line` (hairline) · `border-line-strong` · `border-control` (inputs).
Ink: `text-ink` · `text-ink-2` · `text-ink-3`.
Accent (vermilion, "the pen"): `bg-accent text-on-accent` for the one primary
button, `text-accent` links, focus rings, `bg-accent/[0.08]` selection.
Inverse: `bg-ink text-paper` for tooltips, toasts, dark chips.
Tones: `success` (confirmed, paid, checked in), `warning` (waitlisted, due soon,
low stock), `danger` (cancelled, overdue, sold out), `info` (invited, scheduled).
Badge wash `bg-<tone>/10 text-<tone>`.
Track pigments (agenda only): `track-1` … `track-5`, muted, used as a 3px rule
and a 6% wash, never as a fill behind text.

Radii: `rounded-xs` 4 · `rounded-sm` 6 · `rounded-md` 8 (buttons, inputs) ·
`rounded-lg` 12 (cards) · `rounded-xl` 16 (dialogs, sheets) · `rounded-2xl` 20
(ticket, hero panels) · `rounded-full`.
Shadows: `shadow-hairline` · `shadow-raised` · `shadow-pop` · `shadow-sheet`.
Easing: `ease-out-expo` (enter), `ease-in-out-quart` (move).

Type: **Bricolage Grotesque** (display), **Hanken Grotesk** (UI),
**Instrument Serif** italic (Event Site accents only), **JetBrains Mono** (codes).
Icons: **Phosphor** (`@phosphor-icons/react`), weight `regular` in UI, `bold`
inside 13px chips, `duotone` for empty states only.

The Check-in app uses the dark theme (`class="dark"` on `<html>`).

---

## 6. Signature elements (all in `@project/shared/ui`)

- **TicketStub**: 20px radius, notched perforation between body and stub,
  event name, attendee, ticket, date, QR (left) and code (mono). Gentle tilt on
  hover on the Event Site only.
- **CapacityMeter**: 8px bar, sold in ink, remaining in sunken, waitlist as a
  hatched overflow in warning. Label row: "142 of 200 sold · 12 waitlisted".
- **Countdown**: "203 days to go" pill in admin; big segmented countdown on the
  site hero.
- **EventMark**: a rounded square in the accent with the event monogram (`FW`).
- **Avatar**: photo or initials on a warm pigment from the name.
- **Wordmark**: sponsors without a logo render as a typographic wordmark.
- **StatusBadge**: dot + word in the tone wash.
- **EmptyState**, **Skeleton**, **ErrorState**: one of each, used everywhere.

---

## 7. Behaviour rules

- Capacity: a ticket's `Quantity` counts **Confirmed** attendees. When full,
  new registrations are **Waitlisted**. Cancelling a confirmed attendee
  promotes the oldest waitlisted attendee on that ticket and emails them.
- Sales window: a ticket sells between `Sales Start` and `Sales End` (empty =
  open). `Hidden` tickets sell only with a promo code linked to them.
- Promo codes: `Discount Percent` off the price, `Max Uses` counted over
  non-cancelled attendees, only for linked tickets (none linked = any ticket).
- Payments are not taken. Paid tickets record `Amount Due` and
  `Payment Status = Unpaid`; free or 100%-discounted ones are `Free`. The
  `register` logic in `packages/shared/server/registration.ts` has one marked
  place where a checkout step goes.
- Email never goes to reserved demo domains (`example.com`, `*.example`,
  `*.test`), so seeded people never receive mail.
- Portal roles come from the signed-in email: a matching Speaker row, a
  matching Sponsor `Contact Email`, and/or Attendee rows. No platform roles.

---

## 8. Event config

`packages/shared/event.ts` holds the event's name, tagline, dates, timezone,
venue, travel notes and FAQ. They are code on purpose: they change once, at
setup, and every app reads the same file. Ticket sales windows and capacity
live in the database because staff change them during the event cycle.

---

## 9. Code patterns

**Layout.** Each app: `src/routes/` (file routes: `__root.tsx` is the document
shell, `_app.tsx` the layout, one file per page),
`src/components/` (app chrome), `src/features/<area>/` (a page plus its parts and
a `queries.ts`), `src/functions/<name>.functions.ts` (one server function per
file, built with `signedInFn` or `publicFn` and a `.validator`). Shared code is
imported as `@project/shared/...`; the ticket stub is
`@project/shared/ui/TicketStub` (kept out of the barrel so Check-in doesn't
bundle the QR library).

**Server functions.** Validate with zod, read with `zite.sql()` (SDK names, every
identifier double-quoted, values through `params`), write with the table
client. Reuse `packages/shared/server`: `readers.ts` for tickets, sessions,
speakers, sponsors and attendees; `registration.ts` for every attendee create,
cancel and promote; `email.ts` for every email. Throw `ZiteError(message,
code)` with a sentence the person can act on; it is shown in a toast.

**Data fetching.** React Query only. Each feature's `queries.ts` builds keys
from `roots` in `src/lib/queryKeys.ts`, exports `queryOptions` that the route
loaders prefetch, and wraps every query in a named hook.
Mutations invalidate their domain root; anything that changes attendees
invalidates `attendeeDependents`. High-frequency toggles (task done, check-in,
board drag) update optimistically and roll back with a toast on error.

**States.** `isPending` → a skeleton shaped like the content.
`isError` → `<ErrorState onRetry>`. Empty → `<EmptyState>` with one action.
Pending mutations → `loading` on the button that started them, and the rest of
the form disabled. Success → a short toast in plain words ("Lena invited").

**Motion.** `pageEnter` on pages, `listStagger` / `listItem` on lists,
`layoutId` for moving indicators, `AnimatePresence` for rows that leave.
Durations 150–400ms, `ease-out-expo`. Never animate layout on every keystroke.
