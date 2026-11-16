import { Info, Warning } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { EVENT, daysUntilEvent, eventPhase } from '@project/shared/event';
import { fmtNumber, plural } from '@project/shared/format';
import { Skeleton } from '@project/shared/ui';
import { demoSentence, sentToast, useAudiencePreview, useSendFeedbackRequest, useSendReminders } from './queries';
import { SendConfirm } from './SendConfirm';
import { errorText } from '@project/shared/errors';

function reminderSubject() {
  const days = daysUntilEvent();
  const when = days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
  return `${EVENT.shortName} starts ${when}`;
}

function CountSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy aria-label="Counting recipients">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

function Note({ icon: Icon, tone = 'neutral', children }: { icon: typeof Info; tone?: 'neutral' | 'warning'; children: React.ReactNode }) {
  return (
    <p className={tone === 'warning' ? 'flex gap-2.5 rounded-md bg-warning/10 px-3 py-2.5 text-meta text-warning' : 'flex gap-2.5 rounded-md bg-sunken px-3 py-2.5 text-meta text-ink-2'}>
      <Icon size={16} className="mt-px shrink-0" />
      <span>{children}</span>
    </p>
  );
}

const scheduleNote = `Reminders also go out on their own at 9:00 AM ${EVENT.timezoneLabel}, two days before the event and on the morning it starts.`;

export function ReminderDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const due = useAudiencePreview({ audience: 'reminderDue' }, { enabled: open });
  const all = useAudiencePreview({ audience: 'confirmed' }, { enabled: open });
  const send = useSendReminders();
  const loading = due.isPending || all.isPending || due.isFetching;
  const dueCount = due.data?.count ?? 0;
  const allCount = all.data?.count ?? 0;
  const resend = !loading && dueCount === 0 && allCount > 0;
  const target = resend ? all.data : due.data;
  const note = target ? demoSentence(target.count, target.demoCount) : null;

  return (
    <SendConfirm
      open={open}
      onOpenChange={onOpenChange}
      title="Send the reminder now?"
      description={
        loading ? undefined : allCount === 0 ? (
          'No one is confirmed yet, so there’s nobody to remind.'
        ) : resend ? (
          <>
            Everyone confirmed has already had a reminder. Sending again emails “{reminderSubject()}” to all{' '}
            <strong className="font-semibold text-ink">{plural(allCount, 'confirmed attendee')}</strong>.
          </>
        ) : (
          <>
            “{reminderSubject()}” goes to <strong className="font-semibold text-ink">{plural(dueCount, 'confirmed attendee')}</strong> who
            {dueCount === 1 ? ' hasn’t' : ' haven’t'} had a reminder yet, each with their QR code and a link to their ticket.
          </>
        )
      }
      confirmLabel={loading ? 'Counting' : resend ? `Resend to all ${fmtNumber(allCount)}` : `Send to ${fmtNumber(dueCount)}`}
      pending={send.isPending}
      disabled={loading || (dueCount === 0 && allCount === 0)}
      onConfirm={() =>
        send.mutate(resend, {
          onSuccess: r => {
            toast.success(sentToast(r, 'Reminder sent'));
            onOpenChange(false);
          },
          onError: e => toast.error(errorText(e)),
        })
      }
    >
      <div className="flex flex-col gap-2">
        {loading && <CountSkeleton />}
        {note && !loading && (
          <Note icon={Info}>{note}</Note>
        )}
        <Note icon={Info}>{scheduleNote}</Note>
      </div>
    </SendConfirm>
  );
}

export function FeedbackRequestDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const preview = useAudiencePreview({ audience: 'feedbackRequest' }, { enabled: open });
  const send = useSendFeedbackRequest();
  const loading = preview.isPending || preview.isFetching;
  const count = preview.data?.count ?? 0;
  const who = preview.data?.label === 'Checked-in attendees' ? 'checked-in attendee' : 'confirmed attendee';
  const upcoming = eventPhase() === 'upcoming';
  const note = preview.data ? demoSentence(preview.data.count, preview.data.demoCount) : null;

  return (
    <SendConfirm
      open={open}
      onOpenChange={onOpenChange}
      title="Ask for feedback?"
      description={
        loading ? undefined : count === 0 ? (
          'No one is confirmed yet, so there’s nobody to ask.'
        ) : (
          <>
            “How was {EVENT.shortName}?” goes to <strong className="font-semibold text-ink">{plural(count, who)}</strong>, with a link to rate the event
            from their ticket page.
          </>
        )
      }
      confirmLabel={loading ? 'Counting' : `Send to ${fmtNumber(count)}`}
      pending={send.isPending}
      disabled={loading || count === 0}
      onConfirm={() =>
        send.mutate(undefined, {
          onSuccess: r => {
            toast.success(sentToast(r, 'Feedback request sent'));
            onOpenChange(false);
          },
          onError: e => toast.error(errorText(e)),
        })
      }
    >
      {(loading || upcoming || note) && (
        <div className="flex flex-col gap-2">
          {loading && <CountSkeleton />}
          {upcoming && !loading && (
            <Note icon={Warning} tone="warning">
              {EVENT.name} hasn’t happened yet, so most people won’t have much to rate. This usually goes out the day after it ends.
            </Note>
          )}
          {note && !loading && (
            <Note icon={Info}>{note}</Note>
          )}
        </div>
      )}
    </SendConfirm>
  );
}
