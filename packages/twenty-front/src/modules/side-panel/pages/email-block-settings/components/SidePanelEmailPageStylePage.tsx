import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { activeEmailEditorState } from '@/activities/emails/states/activeEmailEditorState';
import { EmailHtmlModeSection } from '@/side-panel/pages/email-block-settings/components/EmailHtmlModeSection';
import { EmailPageStyleSection } from '@/side-panel/pages/email-block-settings/components/EmailPageStyleSection';
import { EmailViewSection } from '@/side-panel/pages/email-block-settings/components/EmailViewSection';
import { StyledEmailSidePanelHint } from '@/side-panel/pages/email-block-settings/components/StyledEmailSidePanelHint';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[2]};
`;

export const SidePanelEmailPageStylePage = () => {
  const { t } = useLingui();
  const activeEmailEditor = useAtomStateValue(activeEmailEditorState);

  if (
    !isDefined(activeEmailEditor) ||
    (activeEmailEditor.mode === 'rich' && activeEmailEditor.editor.isDestroyed)
  ) {
    return (
      <StyledEmailSidePanelHint>{t`Open an email editor to edit the page style.`}</StyledEmailSidePanelHint>
    );
  }

  return (
    <StyledContainer>
      <EmailViewSection />
      <EmailHtmlModeSection />
      {activeEmailEditor.mode === 'rich' ? (
        <EmailPageStyleSection editor={activeEmailEditor.editor} />
      ) : (
        <StyledEmailSidePanelHint>{t`Page styles don't apply to an HTML email: its HTML sets its own styles.`}</StyledEmailSidePanelHint>
      )}
    </StyledContainer>
  );
};
