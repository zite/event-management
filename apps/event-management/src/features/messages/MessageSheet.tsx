import { CopySimple } from '@phosphor-icons/react';
import { fmtDateTime, fmtNumber, fmtRelative } from '@project/shared/format';
import { Button, Sheet } from '@project/shared/ui';
import { paragraphs } from './EmailPreview';
import { KindBadge } from './kinds';
import type { MessageRow } from './queries';

export function MessageSheet({ message, onClose, onReuse }: { message: MessageRow | null; onClose: () => void; onReuse: (m: MessageRow) => void }) {
  const m = message;
  return (
    <Sheet
      open={!!m}
      onOpenChange={o => !o && onClose()}
      eyebrow={m?.kind ?? 'Message'}
      title={m?.subject ?? ''}
      footer={
        m?.kind === 'Announcement' ? (
          <Button variant="secondary" icon={<CopySimple size={18} />} onClick={() => m && onReuse(m)}>
            Use as a new draft
          </Button>
        ) : undefined
      }
    >
      {m && (
        <div className="flex flex-col gap-6 px-6 py-6">
          <dl className="grid grid-cols-[112px_1fr] gap-x-4 gap-y-3 text-ui">
            <dt className="text-ink-3">Kind</dt>
            <dd>
              <KindBadge kind={m.kind} />
            </dd>
            <dt className="text-ink-3">Audience</dt>
            <dd className="text-ink">{m.audience || 'Not recorded'}</dd>
            <dt className="text-ink-3">Recipients</dt>
            <dd className="tabular text-ink">
              {fmtNumber(m.recipients)} {m.recipients === 1 ? 'person' : 'people'}
            </dd>
            <dt className="text-ink-3">Sent</dt>
            <dd className="text-ink">
              {fmtDateTime(m.sentAt)} <span className="text-ink-3">· {fmtRelative(m.sentAt)}</span>
            </dd>
            <dt className="text-ink-3">Sent by</dt>
            <dd className="text-ink">{m.sentBy || 'The event team'}</dd>
          </dl>

          <section>
            <h3 className="mb-2 text-micro uppercase text-ink-3">Message</h3>
            <div className="flex flex-col gap-3 rounded-lg bg-paper px-5 py-5 text-body text-ink ring-1 ring-inset ring-line">
              {m.kind === 'Announcement' && <p className="text-ink-3">Hi [first name],</p>}
              {paragraphs(m.body).length ? (
                paragraphs(m.body).map((p, i) => (
                  <p key={i} className="whitespace-pre-line text-pretty">
                    {p}
                  </p>
                ))
              ) : (
                <p className="text-ink-3">No body was recorded for this message.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </Sheet>
  );
}
