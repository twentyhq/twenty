import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useId, useState } from 'react';
import { IconCalendar, IconClock } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { useFormatAiChatThreadDate } from '@/ai-chat/threads/hooks/useFormatAiChatThreadDate';
import {
  type AiChatThreadSnoozeOption,
  getAiChatThreadSnoozeOptions,
} from '@/ai-chat/threads/utils/getAiChatThreadSnoozeOptions';
import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CommandMenuItemDropdownTrigger } from '@/command-menu/components/CommandMenuItemDropdownTrigger';
import { SidePanelList } from '@/side-panel/components/SidePanelList';
import { SnoozeAiChatUntilDatePicker } from '@/side-panel/pages/snooze-ai-chat/components/SnoozeAiChatUntilDatePicker';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

const SNOOZE_UNTIL_DATE_ITEM_ID = 'snoozeUntilDate';

const StyledSeparatorContainer = styled.div`
  padding: ${themeCssVariables.spacing[1]} 0;
`;

type SnoozeInboxThreadOptionsProps = {
  onSnooze: (snoozedUntil: Date) => void;
  disabled?: boolean;
};

export const SnoozeInboxThreadOptions = ({
  onSnooze,
  disabled = false,
}: SnoozeInboxThreadOptionsProps) => {
  const { t } = useLingui();
  const { formatAiChatThreadDateTime } = useFormatAiChatThreadDate();
  const { openDropdown } = useOpenDropdown();
  const { closeDropdown } = useCloseDropdown();
  const { userTimezone } = useUserTimezone();
  const [optionsComputedAt, setOptionsComputedAt] = useState(() => new Date());
  const untilDateDropdownId = useId();

  const snoozeOptions = getAiChatThreadSnoozeOptions({
    now: optionsComputedAt,
    timeZone: userTimezone,
  });

  // An option can pass while the page stays open, so the list is refreshed
  // instead of snoozing into the past
  const handleOptionPick = (option: AiChatThreadSnoozeOption) => {
    if (disabled) {
      return;
    }

    const now = new Date();

    if (option.date <= now) {
      setOptionsComputedAt(now);
      return;
    }

    onSnooze(option.date);
  };

  const handleUntilDatePick = (snoozedUntil: Date) => {
    closeDropdown(untilDateDropdownId);
    onSnooze(snoozedUntil);
  };

  const handleUntilDateDropdownOpen = () => {
    if (disabled) {
      return;
    }

    openDropdown({
      dropdownComponentInstanceIdFromProps: untilDateDropdownId,
    });
  };

  return (
    <SidePanelList
      selectableItemIds={[
        ...snoozeOptions.map(({ key }) => key),
        SNOOZE_UNTIL_DATE_ITEM_ID,
      ]}
    >
      {snoozeOptions.map((option) => (
        <SelectableListItem
          key={option.key}
          itemId={option.key}
          onEnter={() => handleOptionPick(option)}
        >
          <CommandMenuItem
            id={option.key}
            Icon={IconClock}
            label={t(option.label)}
            description={formatAiChatThreadDateTime(option.date)}
            contextualTextPosition="right"
            disabled={disabled}
            onClick={() => handleOptionPick(option)}
          />
        </SelectableListItem>
      ))}
      <StyledSeparatorContainer>
        <DropdownMenuSeparator />
      </StyledSeparatorContainer>
      <SelectableListItem
        itemId={SNOOZE_UNTIL_DATE_ITEM_ID}
        onEnter={handleUntilDateDropdownOpen}
      >
        <DropdownRoot dropdownId={untilDateDropdownId} type="panel">
          <CommandMenuItemDropdownTrigger
            id={SNOOZE_UNTIL_DATE_ITEM_ID}
            Icon={IconCalendar}
            label={t`Day & Time`}
            disabled={disabled}
          />
          <DropdownContent
            side="bottom"
            align="start"
            width="auto"
            collisionPadding={{ left: 0, right: 0 }}
          >
            <SnoozeAiChatUntilDatePicker onSnooze={handleUntilDatePick} />
          </DropdownContent>
        </DropdownRoot>
      </SelectableListItem>
    </SidePanelList>
  );
};
