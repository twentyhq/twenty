import { type InboxAttentionLevel } from 'twenty-shared/ai';
import { type BadgeColor } from 'twenty-ui/primitives/data-display';

export const INBOX_ATTENTION_LEVEL_BADGE_COLORS: Record<
  InboxAttentionLevel,
  BadgeColor
> = {
  NONE: 'tertiary',
  GRAY: 'tertiary',
  RED: 'red',
};
