import { z } from 'zod/v3';
import { signedInFn, ZiteError } from 'zitejs/start';
import { zite, type SponsorsRecordInput } from 'zitejs/db';
import { EMAIL_RE, normalizeEmail } from '@project/shared/format';
import { httpUrl } from '@project/shared/server/site-input';
import { sponsorshipAvailability } from '@project/shared/server/sponsorship';
import { str } from '@project/shared/server/sql';

const Input = z.object({
  id: z.string().optional(),
  companyName: z.string().trim(),
  tier: z.enum(['Platinum', 'Gold', 'Silver', 'Community']),
  amount: z.number().min(0),
  status: z.enum(['Prospect', 'Committed', 'Paid']),
  source: z.enum(['Outreach', 'Website inquiry']),
  contactName: z.string().trim(),
  contactEmail: z.string().trim(),
  website: z.string().trim(),
  boothNumber: z.string().trim(),
  staffPasses: z.number().int().min(0).max(500),
  description: z.string().trim(),
  notes: z.string().trim(),
  /** A new logo URL, null to remove it; omit to keep the current one. */
  logoUrl: httpUrl.nullable().optional(),
});

export const saveSponsor = signedInFn({
  method: 'POST',
  description: 'Creates or updates a sponsor: company, tier, amount, contact, booth, staff passes and logo',
})
  .validator(Input)
  .handler(async ({ data: raw }) => {
    const input = Input.parse(raw);
    if (!input.companyName) throw new ZiteError('Add the company name.', 'BAD_REQUEST');
    const contactEmail = normalizeEmail(input.contactEmail);
    if (contactEmail && !EMAIL_RE.test(contactEmail)) throw new ZiteError('That contact email doesn’t look right.', 'BAD_REQUEST');
    const website = input.website && !/^https?:\/\//i.test(input.website) ? `https://${input.website}` : input.website;

    const record: Partial<SponsorsRecordInput> = {
      companyName: input.companyName,
      tier: input.tier,
      amount: input.amount,
      status: input.status,
      source: input.source,
      contactName: input.contactName,
      contactEmail,
      website,
      boothNumber: input.boothNumber.toUpperCase(),
      staffPasses: input.staffPasses,
      description: input.description,
      notes: input.notes,
    };
    if (input.logoUrl !== undefined) {
      record.logo = input.logoUrl ? [{ url: input.logoUrl, filename: `${input.companyName} logo` }] : null;
    }

    // A sponsor takes a package spot when it newly holds a tier as Committed or Paid.
    let takesSpot = input.status !== 'Prospect';
    let id = input.id;
    if (id) {
      const existing = await zite.sponsors.findOne({ id, fields: ['id', 'status', 'tier'] });
      if (!existing) throw new ZiteError('This sponsor was deleted. Refresh to see the latest board.', 'NOT_FOUND');
      takesSpot = takesSpot && (str(existing.status) === 'Prospect' || str(existing.tier) !== input.tier);
      await zite.sponsors.update({ id, record });
    } else {
      const created = await zite.sponsors.create({ record });
      id = created.id;
    }

    let warning: string | null = null;
    if (takesSpot) {
      const pkg = (await sponsorshipAvailability()).find(p => p.tier === input.tier);
      if (pkg && pkg.taken > pkg.spots) warning = `${input.tier} is now over its ${pkg.spots} ${pkg.spots === 1 ? 'spot' : 'spots'}`;
    }
    return { id, warning };
  });

export type SaveSponsorInputType = NonNullable<Parameters<typeof saveSponsor>[0]>['data'];
