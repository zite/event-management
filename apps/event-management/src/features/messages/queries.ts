import { queryOptions, keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listMessages, type ListMessagesOutputType } from '../../functions/listMessages.functions';
import { previewAudience, type PreviewAudienceInputType } from '../../functions/previewAudience.functions';
import { sendFeedbackRequest } from '../../functions/sendFeedbackRequest.functions';
import { sendMessage, type SendMessageInputType } from '../../functions/sendMessage.functions';
import { sendReminders } from '../../functions/sendReminders.functions';
import { roots } from '../../lib/queryKeys';

export type MessagesData = ListMessagesOutputType;
export type MessageRow = MessagesData['messages'][number];
export type AudienceInput = PreviewAudienceInputType;

export const messageKeys = {
  all: roots.messages,
  list: () => [...roots.messages, 'list'] as const,
  preview: (a: AudienceInput) => [...roots.messages, 'preview', a.audience, a.ticketId ?? null] as const,
};

export const messagesQuery = queryOptions({ queryKey: messageKeys.list(), queryFn: () => listMessages({ data: {} }) });

export function useMessages() {
  return useQuery(messagesQuery);
}

/** Live recipient count for an audience. Keeps the last count on screen while the next one loads. */
export function useAudiencePreview(input: AudienceInput | null, opts: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: input ? messageKeys.preview(input) : [...roots.messages, 'preview', 'none'],
    queryFn: () => previewAudience({ data: input! }),
    enabled: !!input && (opts.enabled ?? true),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SendMessageInputType) => sendMessage({ data: input ?? {} }),
    onSuccess: r => {
      qc.setQueryData<MessagesData>(messageKeys.list(), old => (old ? { ...old, messages: [r.message, ...old.messages.filter(m => m.id !== r.message.id)] } : old));
      qc.invalidateQueries({ queryKey: roots.messages });
    },
  });
}

export function useSendReminders() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (force: boolean) => sendReminders({ data: { force } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: roots.messages });
      qc.invalidateQueries({ queryKey: roots.attendees });
    },
  });
}

export function useSendFeedbackRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => sendFeedbackRequest({ data: {} }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: roots.messages });
    },
  });
}

/** "Sent to 55 people · 4 recorded on demo addresses" */
export function sentToast(r: { sent: number; skipped: number; recipients: number }, what = 'Sent'): string {
  const people = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'person' : 'people'}`;
  if (r.recipients === 0) return 'Nobody needed it, so nothing was sent';
  if (r.sent === 0) return `Recorded for ${people(r.skipped)} on demo addresses`;
  if (r.skipped === 0) return `${what} to ${people(r.sent)}`;
  return `${what} to ${people(r.sent)} · ${r.skipped.toLocaleString('en-US')} recorded on demo addresses`;
}

/** "59 people · 4 on demo addresses will be recorded, not sent" */
export function demoNote(count: number, demo: number): string | null {
  if (!demo || !count) return null;
  if (demo === count) return count === 1 ? 'on a demo address: recorded, not sent' : 'all on demo addresses: recorded, not sent';
  return `${demo.toLocaleString('en-US')} on demo addresses will be recorded, not sent`;
}

/** The confirm-step sentence about demo addresses, or null when every address is real. */
export function demoSentence(count: number, demo: number): string | null {
  if (!demo || !count) return null;
  if (demo === count)
    return count === 1
      ? 'This person is on a demo address, so the email is recorded in the log but not sent.'
      : `All ${count.toLocaleString('en-US')} are on demo addresses, so the send is recorded in the log but nothing is emailed.`;
  return `${demo.toLocaleString('en-US')} of them are on demo addresses. Those are recorded in the log but not emailed.`;
}
