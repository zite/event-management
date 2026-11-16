import { PaperPlaneTilt, UsersThree } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useDebounce } from 'use-debounce';
import { EVENT } from '@project/shared/event';
import { plural } from '@project/shared/format';
import { Button, Card, CardHeader, Field, Input, Select, Skeleton, Switch, Textarea, cn } from '@project/shared/ui';
import { ATTENDEE_OPTIONS, PEOPLE_OPTIONS, audiencePhrase, isAttendeeAudience, toAudienceInput, type AudienceValue } from './audiences';
import { EmailPreview } from './EmailPreview';
import { demoNote, demoSentence, sentToast, useAudiencePreview, useSendMessage } from './queries';
import { SendConfirm } from './SendConfirm';
import { errorText } from '@project/shared/errors';

export type DraftSeed = { subject: string; body: string; nonce: number };

export function Composer({
  tickets,
  seed,
  onSent,
}: {
  tickets: { id: string; name: string; confirmed: number }[];
  seed: DraftSeed | null;
  onSent: (messageId: string) => void;
}) {
  const [audience, setAudience] = useState<AudienceValue>('confirmed');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [withTicket, setWithTicket] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const send = useSendMessage();

  useEffect(() => {
    if (!seed) return;
    setSubject(seed.subject);
    setBody(seed.body);
  }, [seed]);

  const [debouncedAudience] = useDebounce(audience, 220);
  const input = useMemo(() => toAudienceInput(debouncedAudience), [debouncedAudience]);
  const preview = useAudiencePreview(input);
  const counting = preview.isFetching || debouncedAudience !== audience;
  const count = preview.data?.count ?? 0;
  const note = preview.data ? demoNote(preview.data.count, preview.data.demoCount) : null;

  const attendee = isAttendeeAudience(audience);
  const ticketLink = attendee && withTicket;
  const dirty = subject.trim() !== '' || body.trim() !== '';
  const ready = subject.trim() !== '' && body.trim() !== '' && !counting && count > 0;
  const status = !subject.trim()
    ? 'Add a subject to send'
    : !body.trim()
      ? 'Write the message to send'
      : counting
        ? 'Counting recipients'
        : count === 0
          ? 'Nobody is in this audience yet'
          : `Ready for ${plural(count, 'person', 'people')}`;

  const reset = () => {
    setSubject('');
    setBody('');
  };

  const submit = () =>
    send.mutate(
      { ...toAudienceInput(audience), subject: subject.trim(), body: body.trim(), includeTicketLink: ticketLink },
      {
        onSuccess: r => {
          toast.success(sentToast(r));
          setConfirming(false);
          reset();
          onSent(r.message.id);
        },
        onError: e => {
          setConfirming(false);
          toast.error(errorText(e));
        },
      },
    );

  return (
    <Card className="flex flex-col">
      <CardHeader title="New message" description={`Sent from ${EVENT.organizer.name}, replies go to ${EVENT.organizer.email}`} />
      <fieldset disabled={send.isPending} className="flex flex-col gap-5 px-5 pb-6 pt-5 sm:px-6">
        <div className="flex flex-col gap-2">
          <Field label="To">
            {id => (
              <Select id={id} value={audience} onChange={e => setAudience(e.target.value as AudienceValue)}>
                <optgroup label="Attendees">
                  {ATTENDEE_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
                {tickets.length > 0 && (
                  <optgroup label="By ticket">
                    {tickets.map(t => (
                      <option key={t.id} value={`ticket:${t.id}`}>
                        Ticket: {t.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Speakers and sponsors">
                  {PEOPLE_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
              </Select>
            )}
          </Field>
          <div className="flex min-h-[20px] items-start gap-2 text-meta" aria-live="polite">
            <UsersThree size={16} className="mt-px shrink-0 text-ink-3" />
            {preview.isError ? (
              <span className="text-danger">Couldn’t count who this reaches. Pick the audience again.</span>
            ) : counting && !preview.data ? (
              <Skeleton className="h-3.5 w-48" />
            ) : (
              <span className={cn('flex min-w-0 flex-wrap items-center gap-x-2 transition-opacity', counting && 'opacity-50')}>
                <span className="tabular whitespace-nowrap font-semibold text-ink">{plural(count, 'person', 'people')}</span>
                {note && (
                  <span className="text-ink-3">
                    <span className="max-sm:hidden">· </span>
                    {note}
                  </span>
                )}
                {counting && <Skeleton className="h-3 w-10" />}
              </span>
            )}
          </div>
        </div>

        <Field label="Subject">
          {id => <Input id={id} value={subject} onChange={e => setSubject(e.target.value)} maxLength={200} placeholder="Doors open at 8:00, and a note on parking" />}
        </Field>

        <Field label="Message" hint="Leave a blank line to start a new paragraph. Each email opens with “Hi” and the person’s first name.">
          {id => (
            <Textarea
              id={id}
              value={body}
              onChange={e => setBody(e.target.value)}
              rows={7}
              maxLength={10000}
              placeholder={'We can’t wait to see you on Thursday.\n\nThe Riverside garage fills up by 8:30, so give yourself a few extra minutes…'}
            />
          )}
        </Field>

        {attendee && (
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-md border border-line px-4 py-3 transition-colors hover:bg-hover/60">
            <span className="min-w-0">
              <span className="block text-ui font-semibold text-ink">Include a link to their ticket</span>
              <span className="block text-meta text-ink-3">Adds a “View your ticket” button that opens their QR code</span>
            </span>
            <Switch checked={withTicket} onCheckedChange={setWithTicket} label="Include a link to their ticket" />
          </label>
        )}
      </fieldset>

      <div className="border-t border-line px-5 pb-6 pt-5 sm:px-6">
        <div className="mb-3 text-micro uppercase text-ink-3">Preview</div>
        <EmailPreview subject={subject} body={body} sampleName={preview.data?.sampleName ?? null} count={preview.data?.count ?? null} withTicket={ticketLink} />
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span className="text-meta text-ink-3">{status}</span>
        <div className="flex items-center justify-end gap-2">
          {dirty && (
            <Button variant="ghost" onClick={reset} disabled={send.isPending}>
              Discard
            </Button>
          )}
          <Button variant="primary" icon={<PaperPlaneTilt size={18} />} disabled={!ready} loading={send.isPending} onClick={() => setConfirming(true)}>
            Send
          </Button>
        </div>
      </div>

      <SendConfirm
        open={confirming}
        onOpenChange={setConfirming}
        title={`Send to ${plural(count, 'person', 'people')}?`}
        description={
          <>
            “{subject.trim()}” goes to {audiencePhrase(audience, tickets)}
            {ticketLink ? ', each with a link to their own ticket' : ''}. Emails can’t be recalled once they’re sent.
          </>
        }
        confirmLabel="Send now"
        pending={send.isPending}
        disabled={!ready}
        onConfirm={submit}
      >
        {preview.data && demoSentence(preview.data.count, preview.data.demoCount) && (
          <p className="rounded-md bg-sunken px-3 py-2.5 text-meta text-ink-2">{demoSentence(preview.data.count, preview.data.demoCount)}</p>
        )}
      </SendConfirm>
    </Card>
  );
}
