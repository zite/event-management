import { ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { EVENT, type SponsorPackage } from '../event';
import { EMAIL_RE, normalizeEmail } from '../format';
import { letters, send } from './email';
import { num, str } from './sql';

export type PackageAvailability = SponsorPackage & { taken: number; left: number };

/** Each package with how many spots Committed and Paid sponsors already hold. */
export async function sponsorshipAvailability(): Promise<PackageAvailability[]> {
  const { rows } = await zite.sql({
    query: `SELECT s."tier" AS "tierName", COUNT(*) AS "takenTotal" FROM "Sponsors" s WHERE s."status" IN ('Committed', 'Paid') GROUP BY s."tier"`,
  });
  const taken = new Map(rows.map(r => [str(r.tierName), num(r.takenTotal)] as [string, number]));
  return EVENT.sponsorship.packages.map(p => {
    const t = taken.get(p.tier) ?? 0;
    return { ...p, taken: t, left: Math.max(0, p.spots - t) };
  });
}

export type InquiryInput = {
  companyName: string;
  contactName: string;
  contactEmail: string;
  website?: string | null;
  tier: string;
  message?: string | null;
};

/**
 * A sponsorship inquiry from the public site becomes a Prospect on the
 * Sponsors board, priced from its package, and both sides get an email.
 */
export async function createSponsorInquiry(input: InquiryInput): Promise<{ id: string; tier: string }> {
  const companyName = input.companyName.trim();
  const contactName = input.contactName.trim();
  const contactEmail = normalizeEmail(input.contactEmail);
  const message = (input.message ?? '').trim().slice(0, 4000);
  const website = (input.website ?? '').trim();
  const pkg = EVENT.sponsorship.packages.find(p => p.tier === input.tier);

  if (companyName.length < 2) throw new ZiteError('Add your company name.', 'BAD_REQUEST');
  if (contactName.length < 2) throw new ZiteError('Add your name.', 'BAD_REQUEST');
  if (!EMAIL_RE.test(contactEmail)) throw new ZiteError('Add a valid work email.', 'BAD_REQUEST');
  if (!pkg) throw new ZiteError('Choose a sponsorship package.', 'BAD_REQUEST');

  const existing = await zite.sql({
    query: `SELECT s.id FROM "Sponsors" s WHERE LOWER(s."contactEmail") = $1 AND s."status" = 'Prospect' LIMIT 1`,
    params: [contactEmail],
  });
  if (existing.rows[0]) {
    throw new ZiteError('We already have an inquiry from this email. The team will be in touch soon.', 'CONFLICT');
  }

  const created = await zite.sponsors.create({
    record: {
      companyName,
      contactName,
      contactEmail,
      website: website ? (/^https?:\/\//.test(website) ? website : `https://${website}`) : null,
      tier: pkg.tier,
      amount: pkg.price,
      staffPasses: pkg.passes,
      status: 'Prospect',
      source: 'Website inquiry',
      inquiryMessage: message || null,
    },
  });

  await Promise.all([
    send(contactEmail, letters.sponsorInquiryReceived({ contactName, companyName, tier: pkg.tier })),
    send(EVENT.organizer.email, letters.sponsorInquiryAlert({ contactName, contactEmail, companyName, tier: pkg.tier, price: pkg.price, message })),
  ]);

  return { id: created.id, tier: pkg.tier };
}
