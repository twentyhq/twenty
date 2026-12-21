import {
  INBOX_THREAD_PRESET_FILTER,
  type InboxThreadPresetFilter,
} from '@/ai/constants/inbox-thread-preset-filter.const';
import { type RecordGqlOperationFilter } from '@/types/RecordGqlOperationFilter';

// TODO(@bosiraphael): remove once the inbox list reads saved views; their saved filters replace these conditions (twentyhq/core-team-issues#3209)
export const turnInboxThreadPresetFilterIntoThreadFieldsRecordGqlOperationFilter =
  ({
    presetFilter,
    workspaceMemberId,
  }: {
    presetFilter: InboxThreadPresetFilter;
    workspaceMemberId: string;
  }): RecordGqlOperationFilter => {
    switch (presetFilter) {
      case INBOX_THREAD_PRESET_FILTER.NEEDS_INPUT:
        return { pendingQuestionMessageId: { is: 'NOT_NULL' } };
      case INBOX_THREAD_PRESET_FILTER.ASSIGNED_TO_ME:
        return { assigneeId: { eq: workspaceMemberId } };
      case INBOX_THREAD_PRESET_FILTER.ASSIGNED_TO_ANYONE:
        return { assigneeId: { is: 'NOT_NULL' } };
      case INBOX_THREAD_PRESET_FILTER.UNASSIGNED:
        return { assigneeId: { is: 'NULL' } };
      case INBOX_THREAD_PRESET_FILTER.OPEN:
      case INBOX_THREAD_PRESET_FILTER.MENTIONS:
      case INBOX_THREAD_PRESET_FILTER.SNOOZED:
      case INBOX_THREAD_PRESET_FILTER.DONE:
        return {};
    }
  };
