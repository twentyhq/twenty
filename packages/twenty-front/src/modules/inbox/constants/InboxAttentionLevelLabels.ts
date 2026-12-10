import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type InboxAttentionLevel } from 'twenty-shared/ai';

export const INBOX_ATTENTION_LEVEL_LABELS: Record<
  Exclude<InboxAttentionLevel, 'NONE'>,
  MessageDescriptor
> = {
  GRAY: msg`Has updates`,
  RED: msg`Needs your attention`,
};
