import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconX } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { LazyMarkdownRenderer } from '@/ai-chat/message-content/components/LazyMarkdownRenderer';
import { SettingsFormAiFieldUpdate } from '@/settings-form-ai/components/SettingsFormAiFieldUpdate';
import { type SettingsFormAiReply } from '@/settings-form-ai/types/SettingsFormAiReply';

const REPLY_MAX_HEIGHT = '200px';

const StyledReply = styled.div`
  align-items: flex-start;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: calc(
    ${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing[1]}
  );
  box-shadow: ${themeCssVariables.boxShadow.strong};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  max-height: ${REPLY_MAX_HEIGHT};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[2]}
    ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};
  pointer-events: auto;
  width: 100%;
`;

const StyledReplyContent = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  max-height: calc(${REPLY_MAX_HEIGHT} - 2 * ${themeCssVariables.spacing[2]});
  min-width: 0;
  overflow-y: auto;
`;

const StyledNotice = styled.div<{ isError: boolean }>`
  color: ${({ isError }) =>
    isError
      ? themeCssVariables.font.color.danger
      : themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
`;

type SettingsFormAiReplyCardProps = {
  reply: SettingsFormAiReply;
  onDismiss: () => void;
};

export const SettingsFormAiReplyCard = ({
  reply,
  onDismiss,
}: SettingsFormAiReplyCardProps) => {
  const { t } = useLingui();

  return (
    <StyledReply role="status">
      <StyledReplyContent>
        {isNonEmptyString(reply.text) && (
          <LazyMarkdownRenderer text={reply.text} noImage />
        )}
        {reply.fieldUpdates.map((fieldUpdate, index) => (
          <SettingsFormAiFieldUpdate
            key={`${fieldUpdate.fieldName}-${index}`}
            fieldUpdate={fieldUpdate}
          />
        ))}
        {reply.isStopped && (
          <StyledNotice isError={false}>{t`Stopped`}</StyledNotice>
        )}
        {isDefined(reply.error) && (
          <StyledNotice isError>{reply.error}</StyledNotice>
        )}
      </StyledReplyContent>
      <LightIconButton size="xs" aria-label={t`Dismiss`} onClick={onDismiss}>
        <IconX />
      </LightIconButton>
    </StyledReply>
  );
};
