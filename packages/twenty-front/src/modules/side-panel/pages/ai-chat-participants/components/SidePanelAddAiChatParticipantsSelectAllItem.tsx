import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useId } from 'react';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Checkbox } from 'twenty-ui/primitives/input';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useSidePanelListItemFocus } from '@/side-panel/hooks/useSidePanelListItemFocus';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { DEFAULT_WORKSPACE_LOGO } from '@/ui/navigation/navigation-drawer/constants/DefaultWorkspaceLogo';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getWorkspaceAvatarColorSeed } from '@/workspace/utils/getWorkspaceAvatarColorSeed';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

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
  const checkboxId = useId();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const workspaceName = currentWorkspace?.displayName?.trim();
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
        render={<label htmlFor={checkboxId} />}
        focused={isSelectedItemId}
        startIcon={
          <StyledCheckboxAndAvatar>
            <Checkbox
              ref={nativeItemRef}
              id={checkboxId}
              hoverable={false}
              aria-label={label}
              checked={checked}
              indeterminate={indeterminate}
              onCheckedChange={onToggle}
              onFocus={handleFocus}
            />
            <Avatar
              name={workspaceName ?? ''}
              colorSeed={getWorkspaceAvatarColorSeed(workspaceName)}
              src={getAbsoluteImageUrl(
                currentWorkspace?.logo ?? DEFAULT_WORKSPACE_LOGO,
              )}
              shape="square"
            />
          </StyledCheckboxAndAvatar>
        }
      >
        {label}
      </ListItem>
    </SelectableListItem>
  );
};
