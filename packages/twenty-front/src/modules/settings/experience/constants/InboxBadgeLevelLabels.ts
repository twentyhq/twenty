import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type InboxAttentionLevel } from 'twenty-shared/ai';

export const INBOX_BADGE_LEVEL_LABELS: Record<
  InboxAttentionLevel,
  MessageDescriptor
> = {
  RED: msg`Red`,
  GRAY: msg`Gray`,
  NONE: msg`None`,
};
