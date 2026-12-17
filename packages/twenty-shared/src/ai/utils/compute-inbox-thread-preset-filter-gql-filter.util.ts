import {
  INBOX_THREAD_PRESET_FILTER,
  type InboxThreadPresetFilter,
} from '@/ai/constants/inbox-thread-preset-filter.const';
import { turnInboxThreadPresetFilterIntoThreadFieldsRecordGqlOperationFilter } from '@/ai/utils/turn-inbox-thread-preset-filter-into-thread-fields-record-gql-operation-filter.util';
import { turnViewPresetFilterIntoRecordGqlOperationFilter } from '@/ai/utils/turn-view-preset-filter-into-record-gql-operation-filter.util';
import { type RecordGqlOperationFilter } from '@/types/RecordGqlOperationFilter';
import { ViewPresetFilter } from '@/types/ViewPresetFilter';

type PresetFilterArgs = {
  presetFilter: InboxThreadPresetFilter;
  workspaceMemberId: string;
};

// TODO(@bosiraphael): remove with the old inbox tabs; maps each tab to the view preset it reads (twentyhq/core-team-issues#3209)
const VIEW_PRESET_FILTER_BY_INBOX_THREAD_PRESET_FILTER: Record<
  InboxThreadPresetFilter,
  ViewPresetFilter
> = {
  [INBOX_THREAD_PRESET_FILTER.OPEN]: ViewPresetFilter.INBOX_OPEN,
  [INBOX_THREAD_PRESET_FILTER.NEEDS_INPUT]: ViewPresetFilter.INBOX_OPEN,
  [INBOX_THREAD_PRESET_FILTER.MENTIONS]: ViewPresetFilter.INBOX_MENTIONS,
  [INBOX_THREAD_PRESET_FILTER.ASSIGNED_TO_ME]: ViewPresetFilter.INBOX_OPEN,
  [INBOX_THREAD_PRESET_FILTER.ASSIGNED_TO_ANYONE]: ViewPresetFilter.INBOX_OPEN,
  [INBOX_THREAD_PRESET_FILTER.UNASSIGNED]: ViewPresetFilter.INBOX_OPEN,
  [INBOX_THREAD_PRESET_FILTER.SNOOZED]: ViewPresetFilter.INBOX_SNOOZED,
  [INBOX_THREAD_PRESET_FILTER.DONE]: ViewPresetFilter.INBOX_DONE,
};

// TODO(@bosiraphael): remove once the inbox list reads saved views; glue with the old inbox tabs (twentyhq/core-team-issues#3209)
export const computeInboxThreadPresetFilterGqlFilter = ({
  presetFilter,
  workspaceMemberId,
}: PresetFilterArgs): RecordGqlOperationFilter => ({
  ...turnInboxThreadPresetFilterIntoThreadFieldsRecordGqlOperationFilter({
    presetFilter,
    workspaceMemberId,
  }),
  ...turnViewPresetFilterIntoRecordGqlOperationFilter({
    presetFilter:
      VIEW_PRESET_FILTER_BY_INBOX_THREAD_PRESET_FILTER[presetFilter],
    currentWorkspaceMemberId: workspaceMemberId,
  }),
});
