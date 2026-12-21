import type { SendMessageInputType } from '../../functions/sendMessage.functions';

type SendAudience = Pick<SendMessageInputType, 'audience' | 'ticketId'>;

export type AudienceValue = 'confirmed' | 'waitlisted' | 'notCheckedIn' | 'checkedIn' | 'speakers' | 'sponsors' | `ticket:${string}`;

export const ATTENDEE_OPTIONS: { value: AudienceValue; label: string }[] = [
  { value: 'confirmed', label: 'All confirmed attendees' },
  { value: 'waitlisted', label: 'Waitlisted' },
  { value: 'notCheckedIn', label: 'Not checked in' },
  { value: 'checkedIn', label: 'Checked in' },
];

export const PEOPLE_OPTIONS: { value: AudienceValue; label: string }[] = [
  { value: 'speakers', label: 'Confirmed speakers' },
  { value: 'sponsors', label: 'Sponsor contacts (Committed and Paid)' },
];

export function toAudienceInput(value: AudienceValue): SendAudience {
  if (value.startsWith('ticket:')) return { audience: 'ticket', ticketId: value.slice(7) };
  return { audience: value as Exclude<SendAudience['audience'], 'ticket'> };
}

export const isAttendeeAudience = (value: AudienceValue) => value !== 'speakers' && value !== 'sponsors';

/** The audience in a sentence: "goes to all confirmed attendees". */
export function audiencePhrase(value: AudienceValue, tickets: { id: string; name: string }[]): string {
  if (value.startsWith('ticket:')) {
    const t = tickets.find(x => x.id === value.slice(7));
    return t ? `confirmed ${t.name} attendees` : 'confirmed attendees on that ticket';
  }
  switch (value) {
    case 'confirmed':
      return 'all confirmed attendees';
    case 'waitlisted':
      return 'everyone on the waitlist';
    case 'notCheckedIn':
      return 'confirmed attendees who haven’t checked in';
    case 'checkedIn':
      return 'attendees who have checked in';
    case 'speakers':
      return 'confirmed speakers';
    case 'sponsors':
      return 'contacts at committed and paid sponsors';
    default:
      return 'this audience';
  }
}
