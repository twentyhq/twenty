import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import {
  AGENT_CHAT_THREAD_PRESET_FILTER,
  type AgentChatThreadPresetFilter,
} from 'twenty-shared/ai';

import { InboxFilterDropdown } from '@/inbox/components/InboxFilterDropdown';
import { INBOX_OPEN_THREAD_PRESET_FILTERS } from '@/inbox/constants/InboxOpenThreadPresetFilters';
import { INBOX_THREAD_PRESET_FILTER_ICONS } from '@/inbox/constants/InboxThreadPresetFilterIcons';
import { INBOX_THREAD_PRESET_FILTER_LABELS } from '@/inbox/constants/InboxThreadPresetFilterLabels';
import { useInboxTriageCounts } from '@/inbox/hooks/useInboxTriageCounts';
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
  const triageCounts = useInboxTriageCounts();
  const { openInboxPresetFilter } = useOpenInboxPresetFilter();
  const countByPresetFilter: Partial<
    Record<AgentChatThreadPresetFilter, number>
  > = {
    [AGENT_CHAT_THREAD_PRESET_FILTER.OPEN]: triageCounts.openCount,
    [AGENT_CHAT_THREAD_PRESET_FILTER.NEEDS_INPUT]: triageCounts.needsInputCount,
    [AGENT_CHAT_THREAD_PRESET_FILTER.MENTIONS]: triageCounts.mentionedCount,
    [AGENT_CHAT_THREAD_PRESET_FILTER.ASSIGNED_TO_ME]:
      triageCounts.assignedToMeCount,
    [AGENT_CHAT_THREAD_PRESET_FILTER.ASSIGNED_TO_ANYONE]:
      triageCounts.assignedCount,
    [AGENT_CHAT_THREAD_PRESET_FILTER.UNASSIGNED]: triageCounts.unassignedCount,
  };

  return (
    <InboxFilterDropdown
      isFiltered={
        isDefined(selectedPresetFilter) &&
        selectedPresetFilter !== AGENT_CHAT_THREAD_PRESET_FILTER.OPEN &&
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
