import { zite } from 'zitejs/db';
import { EVENT } from '../event';

// No 0/O, 1/I/L or U: codes are read aloud at the door.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

function randomCode(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return `${EVENT.codePrefix}-${out}`;
}

/** A confirmation code no attendee has yet. */
export async function newConfirmationCode(): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    const existing = await zite.attendees.findOne({ filters: { confirmationCode: code }, fields: ['id'] });
    if (!existing) return code;
  }
  return randomCode();
}

/** Accepts "fw7k3q9m", "FW 7K3Q9M" or a scanned "FW-7K3Q9M" and returns the canonical form. */
export function normalizeCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const prefix = EVENT.codePrefix.toUpperCase();
  const body = cleaned.startsWith(prefix) ? cleaned.slice(prefix.length) : cleaned;
  return `${prefix}-${body}`;
}
