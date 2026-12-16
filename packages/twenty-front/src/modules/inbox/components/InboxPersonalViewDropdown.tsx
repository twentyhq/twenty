import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import {
  INBOX_THREAD_PRESET_FILTER,
  type InboxThreadPresetFilter,
} from 'twenty-shared/ai';

import { InboxFilterDropdown } from '@/inbox/components/InboxFilterDropdown';
import { INBOX_OPEN_THREAD_PRESET_FILTERS } from '@/inbox/constants/InboxOpenThreadPresetFilters';
import { INBOX_THREAD_PRESET_FILTER_ICONS } from '@/inbox/constants/InboxThreadPresetFilterIcons';
import { INBOX_THREAD_PRESET_FILTER_LABELS } from '@/inbox/constants/InboxThreadPresetFilterLabels';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { useOpenInboxPresetFilter } from '@/inbox/hooks/useOpenInboxPresetFilter';
import { inboxSelectedThreadListSourceState } from '@/inbox/states/inboxSelectedThreadListSourceState';
import { isInboxOpenThreadPresetFilter } from '@/inbox/utils/isInboxOpenThreadPresetFilter';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const InboxPersonalViewDropdown = () => {
  const { t } = useLingui();
  const inboxSelectedThreadListSource = useAtomStateValue(
    inboxSelectedThreadListSourceState,
  );
  const selectedPresetFilter =
    inboxSelectedThreadListSource.type === 'presetFilter'
      ? inboxSelectedThreadListSource.presetFilter
      : undefined;
  const { triageCounts } = useInboxAttention();
  const { openInboxPresetFilter } = useOpenInboxPresetFilter();
  const countByPresetFilter: Partial<Record<InboxThreadPresetFilter, number>> =
    {
      [INBOX_THREAD_PRESET_FILTER.OPEN]: triageCounts.openCount,
      [INBOX_THREAD_PRESET_FILTER.NEEDS_INPUT]: triageCounts.needsInputCount,
      [INBOX_THREAD_PRESET_FILTER.MENTIONS]: triageCounts.mentionedCount,
      [INBOX_THREAD_PRESET_FILTER.ASSIGNED_TO_ME]:
        triageCounts.assignedToMeCount,
      [INBOX_THREAD_PRESET_FILTER.ASSIGNED_TO_ANYONE]:
        triageCounts.assignedCount,
      [INBOX_THREAD_PRESET_FILTER.UNASSIGNED]: triageCounts.unassignedCount,
    };

  return (
    <InboxFilterDropdown
      isFiltered={
        isDefined(selectedPresetFilter) &&
        selectedPresetFilter !== INBOX_THREAD_PRESET_FILTER.OPEN &&
        isInboxOpenThreadPresetFilter(selectedPresetFilter)
      }
      options={INBOX_OPEN_THREAD_PRESET_FILTERS.map((presetFilter) => ({
        key: presetFilter,
        label: t(INBOX_THREAD_PRESET_FILTER_LABELS[presetFilter]),
        Icon: INBOX_THREAD_PRESET_FILTER_ICONS[presetFilter],
        count: countByPresetFilter[presetFilter],
        isSelected: presetFilter === selectedPresetFilter,
        onSelect: () => openInboxPresetFilter(presetFilter),
      }))}
    />
  );
};
