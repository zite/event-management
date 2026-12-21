# Security Policy

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Report it privately through
[GitHub's advisory form](https://github.com/zite/event-management/security/advisories/new),
or email **security@zite.com**. We will acknowledge within three working days and
keep you updated until it is resolved. If you would like credit in the advisory,
say so and we will include you.

## Scope

This repository is a **template**. It is installed into a workspace that you run,
so a report against it is about the application code here: server function
authorization, data exposure between people or organizations, injection through
user-supplied content, that kind of thing.

Vulnerabilities in the **Zite platform itself** (auth, the runtime for server functions and
automations, hosting) go to security@zite.com too, but say which you mean.

## What we already know and treat as by design

- The demo event (Fieldwork 2027) is fictional sample content. Every seeded
  address uses a reserved domain (`.example`, `example.com`), and the email
  helper refuses to send to those domains.
- The Event Site is an external app. Its home, agenda, speakers, sponsors,
  venue, FAQ, registration and sponsorship pages are deliberately public. A
  ticket page is reached by its confirmation code, which is random.
- Anyone can sign in to the Event Site portal with a magic link (sign-up is
  open). What they see is decided by their email alone: a matching attendee,
  a matching speaker, or a sponsor contact on a sponsorship the team has moved
  to Committed or Paid. A visitor with no match sees nothing private.
- Payments are recorded, not taken. No card data passes through this code.

## Supported versions

This is a template rather than a released library. Fixes land on `main` and you
pick them up by merging. There are no maintained release branches.
