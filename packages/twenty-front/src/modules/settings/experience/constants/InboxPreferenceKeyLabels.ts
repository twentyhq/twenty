import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type InboxPreferenceKey } from 'twenty-shared/ai';

export const INBOX_PREFERENCE_KEY_LABELS: Record<
  InboxPreferenceKey,
  MessageDescriptor
> = {
  DIRECT_MESSAGE: msg`Direct messages`,
  MENTION: msg`Mentions`,
  ASSIGNED_INPUT: msg`Questions on chats assigned to you`,
  ASSIGNED: msg`Chats assigned to you`,
  FOLLOWED: msg`Other chats you follow`,
};
