import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { activeEmailEditorState } from '@/activities/emails/states/activeEmailEditorState';
import { EmailHtmlModeSection } from '@/side-panel/pages/email-block-settings/components/EmailHtmlModeSection';
import { EmailPageStyleSection } from '@/side-panel/pages/email-block-settings/components/EmailPageStyleSection';
import { StyledEmailInsertList } from '@/side-panel/pages/email-block-settings/components/StyledEmailInsertList';
import { StyledEmailSidePanelHint } from '@/side-panel/pages/email-block-settings/components/StyledEmailSidePanelHint';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const SidePanelEmailPageStylePage = () => {
  const { t } = useLingui();
  const activeEmailEditor = useAtomStateValue(activeEmailEditorState);

  if (activeEmailEditor?.mode === 'html') {
    return (
      <>
        <StyledEmailSidePanelHint>{t`Page styles don't apply to an HTML email: its HTML sets its own styles.`}</StyledEmailSidePanelHint>
        {isDefined(activeEmailEditor.discardHtml) && (
          <StyledEmailInsertList>
            <EmailHtmlModeSection
              mode="html"
              onDiscardHtml={activeEmailEditor.discardHtml}
            />
          </StyledEmailInsertList>
        )}
      </>
    );
  }

  if (!isDefined(activeEmailEditor) || activeEmailEditor.editor.isDestroyed) {
    return (
      <StyledEmailSidePanelHint>{t`Open an email editor to edit the page style.`}</StyledEmailSidePanelHint>
    );
  }

  return (
    <>
      <EmailPageStyleSection editor={activeEmailEditor.editor} />
      {isDefined(activeEmailEditor.switchToHtml) && (
        <StyledEmailInsertList>
          <EmailHtmlModeSection
            mode="rich"
            onSwitchToHtml={activeEmailEditor.switchToHtml}
          />
        </StyledEmailInsertList>
      )}
    </>
  );
};
