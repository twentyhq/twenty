import { msg } from '@lingui/core/macro';
import { type MessageDescriptor } from '@lingui/core';
import { type InboxThreadPresetFilter } from 'twenty-shared/ai';

export const INBOX_THREAD_PRESET_FILTER_LABELS: Record<
  InboxThreadPresetFilter,
  MessageDescriptor
> = {
  active: msg({ message: 'Open', context: 'Inbox thread status' }),
  needsInput: msg`Needs input`,
  mentions: msg`Mentions`,
  assigned: msg`Assigned to me`,
  assignedToAnyone: msg`Assigned`,
  unassigned: msg`Unassigned`,
  snoozed: msg`Snoozed`,
  done: msg`Done`,
};
