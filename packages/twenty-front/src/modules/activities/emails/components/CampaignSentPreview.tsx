import { CampaignSentEnvelope } from '@/activities/emails/components/CampaignSentEnvelope';
import { StyledCampaignWidgetContainer } from '@/activities/emails/components/CampaignWidgetContainer';
import { EmailBodyEditor } from '@/activities/emails/editor/components/EmailBodyEditor';
import { EmailEditorCanvas } from '@/activities/emails/editor/components/EmailEditorCanvas';
import { CAMPAIGN_BODY_EDITOR_PROFILE } from '@/activities/emails/editor/constants/CampaignBodyEditorProfile';
import { type MessageCampaign } from '@/activities/emails/types/MessageCampaign';
import { StyledWidgetScrollContainer } from '@/ui/layout/components/WidgetContentContainer';
import { useLingui } from '@lingui/react/macro';

type CampaignSentPreviewProps = {
  campaign: MessageCampaign;
};

export const CampaignSentPreview = ({ campaign }: CampaignSentPreviewProps) => {
  const { t } = useLingui();
  return (
    <StyledCampaignWidgetContainer>
      <CampaignSentEnvelope campaign={campaign} />
      <StyledWidgetScrollContainer>
        <EmailBodyEditor
          defaultValue={campaign.bodyTemplate}
          readonly
          profile={CAMPAIGN_BODY_EDITOR_PROFILE}
          EditorComponent={EmailEditorCanvas}
          placeholder={t`No content`}
        />
      </StyledWidgetScrollContainer>
    </StyledCampaignWidgetContainer>
  );
};
