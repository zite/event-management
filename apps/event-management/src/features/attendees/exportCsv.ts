import { EVENT } from '@project/shared/event';
import { dayKey } from '@project/shared/event';
import type { AttendeeRow } from './queries';

const COLUMNS: { label: string; value: (a: AttendeeRow) => string | number | null | undefined }[] = [
  { label: 'Full name', value: a => a.fullName },
  { label: 'Email', value: a => a.email },
  { label: 'Company', value: a => a.company },
  { label: 'Job title', value: a => a.jobTitle },
  { label: 'Phone', value: a => a.phone },
  { label: 'Ticket', value: a => a.ticketName },
  { label: 'Status', value: a => a.status },
  { label: 'Confirmation code', value: a => a.code },
  { label: 'Payment status', value: a => a.paymentStatus },
  { label: 'Amount due', value: a => a.amountDue.toFixed(2) },
  { label: 'Payment reference', value: a => a.paymentReference },
  { label: 'Promo code', value: a => a.promoCode },
  { label: 'Source', value: a => a.source },
  { label: 'Sponsor', value: a => a.sponsorName },
  { label: 'Dietary needs', value: a => a.dietaryNeeds },
  { label: 'Registered at', value: a => a.registeredAt },
  { label: 'Checked in at', value: a => a.checkedInAt },
  { label: 'Checked in by', value: a => a.checkedInBy },
  { label: 'Notes', value: a => a.notes },
];

function cell(v: string | number | null | undefined): string {
  const s = v == null ? '' : String(v);
  // Leading = + - @ would run as a formula when the file opens in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function attendeesCsv(rows: AttendeeRow[]): string {
  const lines = [COLUMNS.map(c => cell(c.label)).join(',')];
  for (const row of rows) lines.push(COLUMNS.map(c => cell(c.value(row))).join(','));
  return `﻿${lines.join('\r\n')}\r\n`;
}

export function downloadCsv(rows: AttendeeRow[], suffix?: string) {
  const slug = EVENT.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const name = [slug, 'attendees', suffix, dayKey(new Date().toISOString())].filter(Boolean).join('-');
  const blob = new Blob([attendeesCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
