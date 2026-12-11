import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconCode, IconTrash } from 'twenty-ui/icon';

import { activeEmailEditorState } from '@/activities/emails/states/activeEmailEditorState';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const EmailHtmlModeSection = () => {
  const { t } = useLingui();
  const activeEmailEditor = useAtomStateValue(activeEmailEditorState);

  const isHtmlMode = activeEmailEditor?.mode === 'html';
  const onClick = isHtmlMode
    ? activeEmailEditor.discardHtml
    : activeEmailEditor?.switchToHtml;

  if (!isDefined(onClick)) {
    return null;
  }

  const Icon = isHtmlMode ? IconTrash : IconCode;

  return (
    <CommandMenuItemSectionGroup heading={t`HTML`}>
      <ListItemButton
        color={isHtmlMode ? 'danger' : undefined}
        startIcon={
          <ListItemIconContainer>
            <Icon size={16} />
          </ListItemIconContainer>
        }
        onClick={onClick}
      >
        {isHtmlMode ? t`Discard HTML and start over` : t`Switch to HTML`}
      </ListItemButton>
    </CommandMenuItemSectionGroup>
  );
};
