/**
 * Root query keys, one per domain. Each feature builds its own keys under its
 * root (`[...roots.attendees, 'list', filters]`), so invalidating a root
 * refreshes every view of that domain.
 */
export const roots = {
  overview: ['overview'],
  attendees: ['attendees'],
  tickets: ['tickets'],
  agenda: ['agenda'],
  speakers: ['speakers'],
  sponsors: ['sponsors'],
  messages: ['messages'],
  tasks: ['tasks'],
  budget: ['budget'],
  feedback: ['feedback'],
  team: ['team'],
} as const;

/** Registering, cancelling or checking someone in changes these views together. */
export const attendeeDependents = [roots.attendees, roots.tickets, roots.overview, roots.sponsors] as const;
