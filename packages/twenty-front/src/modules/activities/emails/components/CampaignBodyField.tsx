import { type Editor } from '@tiptap/core';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useCampaignBodyState } from '@/activities/emails/hooks/useCampaignBodyState';
import { CampaignVariablePicker } from '@/activities/emails/components/CampaignVariablePicker';
import { CampaignEmailBodyContext } from '@/activities/emails/contexts/CampaignEmailBodyContext';
import { EmailBodyEditor } from '@/activities/emails/editor/components/EmailBodyEditor';
import { EmailEditorCanvas } from '@/activities/emails/editor/components/EmailEditorCanvas';
import { CAMPAIGN_BODY_EDITOR_PROFILE } from '@/activities/emails/editor/constants/CampaignBodyEditorProfile';
import { useUploadEmailImage } from '@/activities/emails/hooks/useUploadEmailImage';
import { activeEmailCampaignIdState } from '@/activities/emails/states/activeEmailCampaignIdState';
import { activeEmailEditorState } from '@/activities/emails/states/activeEmailEditorState';
import { type MessageCampaign } from '@/activities/emails/types/MessageCampaign';
import { StyledWidgetScrollContainer } from '@/ui/layout/components/WidgetContentContainer';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type CampaignBodyFieldProps = {
  campaign: MessageCampaign;
};

export const CampaignBodyField = ({ campaign }: CampaignBodyFieldProps) => {
  const { body, setBody, flush, draftResyncKey } = useCampaignBodyState({
    campaign,
  });
  const setActiveEmailEditor = useSetAtomState(activeEmailEditorState);
  const setActiveEmailCampaignId = useSetAtomState(activeEmailCampaignIdState);
  const { uploadEmailImage } = useUploadEmailImage();

  const handleEditorReady = useCallback(
    (editor: Editor | null) => {
      setActiveEmailEditor(editor);
      setActiveEmailCampaignId(isDefined(editor) ? campaign.id : null);
    },
    [setActiveEmailEditor, setActiveEmailCampaignId, campaign.id],
  );

  return (
    <StyledWidgetScrollContainer onBlur={() => flush()}>
      <CampaignEmailBodyContext.Provider
        value={{ campaignId: campaign.id, body }}
      >
        <EmailBodyEditor
          key={draftResyncKey}
          defaultValue={body}
          onChange={setBody}
          profile={CAMPAIGN_BODY_EDITOR_PROFILE}
          EditorComponent={EmailEditorCanvas}
          onEditorReady={handleEditorReady}
          onImageUpload={uploadEmailImage}
          HtmlModeVariablePicker={CampaignVariablePicker}
        />
      </CampaignEmailBodyContext.Provider>
    </StyledWidgetScrollContainer>
  );
};
