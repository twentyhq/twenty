import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { Checkbox } from 'twenty-ui/primitives/input';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useCommandMenuItemWorkspaceSectionContext } from '@/command-menu-item/display/hooks/useCommandMenuItemWorkspaceSectionContext';
import { useSidePanelListItemFocus } from '@/side-panel/hooks/useSidePanelListItemFocus';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledCheckboxAndAvatar = styled.span`
  align-items: center;
  display: inline-flex;
  gap: ${themeCssVariables.spacing[2]};
`;

type SidePanelAddAiChatParticipantsSelectAllItemProps = {
  itemId: string;
  search: string;
  checked: boolean;
  indeterminate: boolean;
  onToggle: () => void;
};

export const SidePanelAddAiChatParticipantsSelectAllItem = ({
  itemId,
  search,
  checked,
  indeterminate,
  onToggle,
}: SidePanelAddAiChatParticipantsSelectAllItemProps) => {
  const { t } = useLingui();
  const { icon } = useCommandMenuItemWorkspaceSectionContext();
  const workspaceName = useAtomStateValue(
    currentWorkspaceState,
  )?.displayName?.trim();
  const everyoneLabel = isNonEmptyString(workspaceName)
    ? t`Everyone in ${workspaceName}`
    : t`Everyone`;
  const label = isNonEmptyString(search.trim())
    ? t`Select all results`
    : everyoneLabel;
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
