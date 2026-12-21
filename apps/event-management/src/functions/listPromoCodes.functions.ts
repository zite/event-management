import { z } from 'zod/v3';
import { signedInFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { promoRowSchema, type PromoRow } from '@project/shared/server/people-schemas';
import { num, str } from '@project/shared/server/sql';

export const listPromoCodes = signedInFn({
  method: 'GET',
  description: 'Lists promo codes with how often each is used and which tickets it applies to',
})
  .validator(z.object({}))
  .handler(async (): Promise<PromoRow[]> => {
    const { rows } = await zite.sql({
      query: `
        SELECT p.id, p."code", p."discountPercent", p."maxUses", p."active", p."notes",
          (SELECT COUNT(*) FROM "AttendeesPromoCodes" l JOIN "Attendees" a ON a.id = l."attendeesId"
            WHERE l."promoCodesId" = p.id AND a."status" <> 'Cancelled') AS "usedTotal",
          (SELECT COUNT(*) FROM "AttendeesPromoCodes" l WHERE l."promoCodesId" = p.id) AS "everTotal",
          COALESCE((
            SELECT json_agg(json_build_object('id', t.id, 'name', t."ticketName", 'visibility', t."visibility")
              ORDER BY t."sortOrder" ASC NULLS LAST, t."ticketName" ASC)
            FROM "PromoCodesTicketTypes" pt JOIN "TicketTypes" t ON t.id = pt."ticketTypesId"
            WHERE pt."promoCodesId" = p.id
          ), '[]'::json) AS "ticketList"
        FROM "PromoCodes" p
        ORDER BY p."active" DESC NULLS LAST, p.created_at ASC
      `,
    });
    return rows.map(r => {
      const list = typeof r.ticketList === 'string' ? JSON.parse(r.ticketList) : (r.ticketList ?? []);
      const maxUses = num(r.maxUses);
      return {
        id: str(r.id),
        code: str(r.code),
        discountPercent: num(r.discountPercent),
        maxUses: maxUses > 0 ? maxUses : null,
        active: r.active === true,
        notes: str(r.notes),
        uses: num(r.usedTotal),
        everUsed: num(r.everTotal),
        tickets: (list as Record<string, unknown>[]).map(t => ({ id: str(t.id), name: str(t.name), visibility: str(t.visibility) || 'Public' })),
      };
    });
  });

export type ListPromoCodesOutputType = Awaited<ReturnType<typeof listPromoCodes>>;
