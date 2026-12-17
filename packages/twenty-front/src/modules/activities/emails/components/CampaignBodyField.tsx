import { useCallback } from 'react';
import { SidePanelPages } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { CampaignHtmlVariableCompletionEffect } from '@/activities/emails/components/CampaignHtmlVariableCompletionEffect';
import { useCampaignBodyState } from '@/activities/emails/hooks/useCampaignBodyState';
import { useCampaignVariables } from '@/activities/emails/hooks/useCampaignVariables';
import { EmailBodyEditor } from '@/activities/emails/editor/components/EmailBodyEditor';
import { EmailEditorCanvas } from '@/activities/emails/editor/components/EmailEditorCanvas';
import { CAMPAIGN_BODY_EDITOR_PROFILE } from '@/activities/emails/editor/constants/CampaignBodyEditorProfile';
import { useUploadEmailImage } from '@/activities/emails/hooks/useUploadEmailImage';
import { getCampaignHtmlVariableMarkers } from '@/activities/emails/utils/getCampaignHtmlVariableMarkers';
import { activeEmailCampaignIdState } from '@/activities/emails/states/activeEmailCampaignIdState';
import { activeEmailEditorState } from '@/activities/emails/states/activeEmailEditorState';
import { campaignEmailPreviewDeviceState } from '@/activities/emails/states/campaignEmailPreviewDeviceState';
import { type ActiveEmailEditor } from '@/activities/emails/types/ActiveEmailEditor';
import { type MessageCampaign } from '@/activities/emails/types/MessageCampaign';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelPageInfoSelector } from '@/side-panel/states/sidePanelPageInfoSelector';
import { StyledWidgetScrollContainer } from '@/ui/layout/components/WidgetContentContainer';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type CampaignBodyFieldProps = {
  campaign: MessageCampaign;
};

export const CampaignBodyField = ({ campaign }: CampaignBodyFieldProps) => {
  const { body, setBody, flush, draftResyncKey } = useCampaignBodyState({
    campaign,
  });
  const setActiveEmailEditor = useSetAtomState(activeEmailEditorState);
  const campaignVariables = useCampaignVariables();
  const knownVariableNames = new Set(campaignVariables.map(({ name }) => name));
  const setActiveEmailCampaignId = useSetAtomState(activeEmailCampaignIdState);
  const { uploadEmailImage } = useUploadEmailImage();
  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
  const sidePanelPage = useAtomStateValue(sidePanelPageInfoSelector).page;
  const campaignEmailPreviewDevice = useAtomStateValue(
    campaignEmailPreviewDeviceState,
  );
  // The preview lasts while Email Style, which sets it, stays open, so Insert always lands in the editor.
  const previewDevice =
    isSidePanelOpened && sidePanelPage === SidePanelPages.EmailPageStyle
      ? campaignEmailPreviewDevice
      : null;

  const handleActiveEditorChange = useCallback(
    (activeEditor: ActiveEmailEditor | null) => {
      setActiveEmailEditor(activeEditor);
      setActiveEmailCampaignId(isDefined(activeEditor) ? campaign.id : null);
    },
    [setActiveEmailEditor, setActiveEmailCampaignId, campaign.id],
  );

  return (
    <StyledWidgetScrollContainer onBlur={() => flush()}>
      <EmailBodyEditor
        key={draftResyncKey}
        defaultValue={body}
        onChange={setBody}
        profile={CAMPAIGN_BODY_EDITOR_PROFILE}
        EditorComponent={EmailEditorCanvas}
        onActiveEditorChange={handleActiveEditorChange}
        onImageUpload={uploadEmailImage}
        previewDevice={previewDevice}
        HtmlVariableCompletionEffect={CampaignHtmlVariableCompletionEffect}
        getHtmlMarkers={(html) =>
          getCampaignHtmlVariableMarkers({ html, knownVariableNames })
        }
      />
    </StyledWidgetScrollContainer>
  );
};
