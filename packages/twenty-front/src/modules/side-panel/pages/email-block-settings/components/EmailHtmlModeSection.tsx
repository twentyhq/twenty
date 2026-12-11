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

  if (activeEmailEditor?.mode === 'html') {
    return isDefined(activeEmailEditor.discardHtml) ? (
      <CommandMenuItemSectionGroup heading={t`HTML`}>
        <ListItemButton
          color="danger"
          startIcon={
            <ListItemIconContainer>
              <IconTrash size={16} />
            </ListItemIconContainer>
          }
          onClick={activeEmailEditor.discardHtml}
        >
          {t`Discard HTML and start over`}
        </ListItemButton>
      </CommandMenuItemSectionGroup>
    ) : null;
  }

  const switchToHtml = activeEmailEditor?.switchToHtml;

  if (!isDefined(switchToHtml)) {
    return null;
  }

  return (
    <CommandMenuItemSectionGroup heading={t`HTML`}>
      <ListItemButton
        startIcon={
          <ListItemIconContainer>
            <IconCode size={16} />
          </ListItemIconContainer>
        }
        onClick={switchToHtml}
      >
        {t`Switch to HTML`}
      </ListItemButton>
    </CommandMenuItemSectionGroup>
  );
};
