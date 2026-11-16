import { Star } from '@phosphor-icons/react';
import { EVENT } from '@project/shared/event';
import { Card, CardHeader, cn } from '@project/shared/ui';

/** A still picture of the form attendees fill in on their ticket page. */
export function AskedPreview() {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="What attendees are asked" description="On their ticket page, once the event is over" />
      <div className="mt-4 flex flex-1 flex-col gap-6 border-t border-line px-5 py-6 sm:px-6" aria-hidden>
        <div>
          <p className="text-ui font-semibold text-ink">How was {EVENT.name} overall?</p>
          <div className="mt-2.5 flex gap-1.5">
            {[1, 2, 3, 4, 5].map(i => (
              <Star key={i} size={26} weight={i <= 4 ? 'fill' : 'regular'} className={i <= 4 ? 'text-ink' : 'text-line-strong'} />
            ))}
          </div>
        </div>
        <div>
          <p className="text-ui font-semibold text-ink">How likely are you to recommend it to a colleague?</p>
          <div className="mt-2.5 grid grid-cols-11 gap-1">
            {Array.from({ length: 11 }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  'tabular grid h-8 place-items-center rounded-sm text-meta font-semibold',
                  i === 9 ? 'bg-ink text-paper' : 'bg-sunken text-ink-2 ring-1 ring-inset ring-line',
                )}
              >
                {i}
              </span>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-meta text-ink-3">
            <span>Not likely</span>
            <span>Very likely</span>
          </div>
        </div>
        <div>
          <p className="text-ui font-semibold text-ink">Anything we should know?</p>
          <div className="mt-2.5 min-h-[76px] rounded-md border border-control bg-card px-3 py-2.5 text-body text-ink-3">
            The workshop on research ops was the best hour of the year…
          </div>
        </div>
      </div>
    </Card>
  );
}
