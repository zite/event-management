import { EVENT, eventDateRange } from '@project/shared/event';
import { firstName, plural } from '@project/shared/format';
import { EventMark, cn } from '@project/shared/ui';

/** Splits a message body the way the email does: a blank line starts a new paragraph. */
export function paragraphs(body: string): string[] {
  return body
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean);
}

const footer = `${EVENT.name} · ${eventDateRange()} · ${EVENT.venue.name}, ${EVENT.venue.address}, ${EVENT.venue.city}`;

/**
 * The email as the recipient will see it: greeting, paragraphs, the ticket
 * button and the event footer, on the paper ground.
 */
export function EmailPreview({
  subject,
  body,
  sampleName,
  count,
  withTicket,
  className,
}: {
  subject: string;
  body: string;
  sampleName: string | null;
  count: number | null;
  withTicket: boolean;
  className?: string;
}) {
  const name = firstName(sampleName) || 'there';
  const ps = paragraphs(body);
  const others = count && count > 1 ? ` and ${plural(count - 1, 'other')}` : '';
  return (
    <div className={cn('rounded-lg bg-paper p-3 ring-1 ring-inset ring-line sm:p-5', className)} aria-label="Email preview">
      <dl className="mb-3 grid grid-cols-[64px_1fr] gap-x-3 gap-y-1 px-1 text-meta">
        <dt className="text-ink-3">From</dt>
        <dd className="truncate text-ink-2">
          {EVENT.organizer.name} <span className="text-ink-3">&lt;{EVENT.organizer.email}&gt;</span>
        </dd>
        <dt className="text-ink-3">To</dt>
        <dd className="truncate text-ink-2">{sampleName ? `${sampleName}${others}` : 'Pick who it goes to'}</dd>
        <dt className="text-ink-3">Subject</dt>
        <dd className={cn('truncate font-semibold', subject.trim() ? 'text-ink' : 'font-normal text-ink-3')}>{subject.trim() || 'No subject yet'}</dd>
      </dl>
      <div className="overflow-hidden rounded-lg border border-line bg-card shadow-hairline">
        <div className="flex items-center gap-2.5 border-b border-line px-5 py-4 sm:px-7">
          <EventMark size="sm" />
          <span className="font-display text-[15px] font-semibold tracking-[-0.01em] text-ink">{EVENT.name}</span>
        </div>
        <div className="flex flex-col gap-3.5 px-5 py-6 text-body text-ink sm:px-7">
          <p>Hi {name},</p>
          {ps.length ? (
            ps.map((p, i) => (
              <p key={i} className="whitespace-pre-line text-pretty">
                {p}
              </p>
            ))
          ) : (
            <p className="text-ink-3">Your message shows up here as you write it.</p>
          )}
          {withTicket && (
            <span className="mt-1 inline-flex h-10 w-fit items-center rounded-md bg-accent px-4 text-ui font-semibold text-on-accent">View your ticket</span>
          )}
        </div>
        <div className="mx-5 border-t border-line sm:mx-7" />
        <p className="px-5 pb-6 pt-4 text-meta text-ink-3 sm:px-7">
          {footer}
          <br />
          Questions? Write to {EVENT.organizer.email}.
        </p>
      </div>
    </div>
  );
}
