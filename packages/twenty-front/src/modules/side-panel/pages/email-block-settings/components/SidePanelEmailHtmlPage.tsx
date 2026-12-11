import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconCode, IconTrash } from 'twenty-ui/icon';

import { activeEmailEditorState } from '@/activities/emails/states/activeEmailEditorState';
import { StyledEmailInsertList } from '@/side-panel/pages/email-block-settings/components/StyledEmailInsertList';
import { StyledEmailSidePanelHint } from '@/side-panel/pages/email-block-settings/components/StyledEmailSidePanelHint';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const SidePanelEmailHtmlPage = () => {
  const { t } = useLingui();
  const activeEmailEditor = useAtomStateValue(activeEmailEditorState);

  if (activeEmailEditor?.mode === 'html') {
    return (
      <>
        <StyledEmailSidePanelHint>{t`This email is written as HTML code. Use Insert to add variables and images, and Preview to see the result.`}</StyledEmailSidePanelHint>
        {isDefined(activeEmailEditor.discardHtml) && (
          <StyledEmailInsertList>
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
          </StyledEmailInsertList>
        )}
      </>
    );
  }

  if (
    !isDefined(activeEmailEditor) ||
    activeEmailEditor.editor.isDestroyed ||
    !isDefined(activeEmailEditor.switchToHtml)
  ) {
    return (
      <StyledEmailSidePanelHint>{t`Open an email editor to write it as HTML.`}</StyledEmailSidePanelHint>
    );
  }

  return (
    <>
      <StyledEmailSidePanelHint>{t`Write the whole email as HTML code, starting from what it looks like now. You can't switch back to the visual editor; you can only discard the HTML and start over.`}</StyledEmailSidePanelHint>
      <StyledEmailInsertList>
        <ListItemButton
          startIcon={
            <ListItemIconContainer>
              <IconCode size={16} />
            </ListItemIconContainer>
          }
          onClick={activeEmailEditor.switchToHtml}
        >
          {t`Switch to HTML`}
        </ListItemButton>
      </StyledEmailInsertList>
    </>
  );
};
