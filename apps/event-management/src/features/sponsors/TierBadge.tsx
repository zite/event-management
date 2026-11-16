import { Crown, Diamond, Handshake, Medal, type Icon } from '@phosphor-icons/react';
import { Badge } from '@project/shared/ui';

export const TIER_ICON: Record<string, Icon> = { Platinum: Diamond, Gold: Crown, Silver: Medal, Community: Handshake };

/** Tiers are ranks, not colours: a neutral badge with a small glyph. */
export function TierBadge({ tier }: { tier: string | null }) {
  if (!tier) return <Badge>No tier</Badge>;
  const Glyph = TIER_ICON[tier] ?? Medal;
  return <Badge icon={<Glyph size={12} weight="bold" className="text-ink-3" />}>{tier}</Badge>;
}
