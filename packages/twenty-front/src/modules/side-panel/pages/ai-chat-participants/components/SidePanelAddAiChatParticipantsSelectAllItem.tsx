import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { Checkbox } from 'twenty-ui/primitives/input';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { useSidePanelListItemFocus } from '@/side-panel/hooks/useSidePanelListItemFocus';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

const StyledCheckboxAndAvatar = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${themeCssVariables.spacing[2]};
`;

type SidePanelAddAiChatParticipantsSelectAllItemProps = {
  itemId: string;
  label: string;
  icon: ReactNode;
  checked: boolean;
  indeterminate: boolean;
  onToggle: () => void;
};

export const SidePanelAddAiChatParticipantsSelectAllItem = ({
  itemId,
  label,
  icon,
  checked,
  indeterminate,
  onToggle,
}: SidePanelAddAiChatParticipantsSelectAllItemProps) => {
  const { nativeItemRef, isSelectedItemId, handleFocus } =
    useSidePanelListItemFocus(itemId);

  return (
    <SelectableListItem itemId={itemId} onEnter={onToggle}>
      <ListItem
        render={<label />}
        focused={isSelectedItemId}
        startIcon={
          <StyledCheckboxAndAvatar>
            <Checkbox
              ref={nativeItemRef}
              hoverable={false}
              aria-label={label}
              checked={checked}
              indeterminate={indeterminate}
              onCheckedChange={onToggle}
              onFocus={handleFocus}
            />
            {icon}
          </StyledCheckboxAndAvatar>
        }
      >
        {label}
      </ListItem>
    </SelectableListItem>
  );
};
