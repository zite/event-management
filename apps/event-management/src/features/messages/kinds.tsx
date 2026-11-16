import { BellRinging, ChatCircleText, HandHeart, Megaphone, Microphone, type Icon } from '@phosphor-icons/react';
import { Badge } from '@project/shared/ui';

const KIND_ICON: Record<string, Icon> = {
  Announcement: Megaphone,
  Reminder: BellRinging,
  'Feedback Request': ChatCircleText,
  'Speaker Invite': Microphone,
  'Sponsor Invite': HandHeart,
};

/** Kind is identity, not status, so every kind wears the neutral wash with its own glyph. */
export function KindBadge({ kind }: { kind: string }) {
  const Icon = KIND_ICON[kind] ?? Megaphone;
  return <Badge icon={<Icon size={13} weight="bold" />}>{kind}</Badge>;
}
