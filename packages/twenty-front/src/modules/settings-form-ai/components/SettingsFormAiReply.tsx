import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { LazyMarkdownRenderer } from '@/ai-chat/message-content/components/LazyMarkdownRenderer';
import { SettingsFormAiKeptFieldEdit } from '@/settings-form-ai/components/SettingsFormAiKeptFieldEdit';
import { type SettingsFormAiReply as SettingsFormAiReplyType } from '@/settings-form-ai/types/SettingsFormAiReply';

const StyledReply = styled.div`
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  max-height: calc(5 * ${themeCssVariables.spacing[10]});
  overflow-y: auto;
  padding: 0 ${themeCssVariables.spacing[3]} ${themeCssVariables.spacing[2]};
`;

const StyledNotice = styled.div<{ isError: boolean }>`
  color: ${({ isError }) =>
    isError
      ? themeCssVariables.font.color.danger
      : themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
`;

type SettingsFormAiReplyProps = {
  reply: SettingsFormAiReplyType;
};

export const SettingsFormAiReply = ({ reply }: SettingsFormAiReplyProps) => {
  const { t } = useLingui();

  const hasText = isNonEmptyString(reply.text);
  const appliedFieldUpdates = reply.fieldUpdates.filter(
    ({ status }) => status === 'APPLIED',
  );
  const keptFieldUpdates = reply.fieldUpdates.flatMap((fieldUpdate) =>
    fieldUpdate.status === 'APPLIED'
      ? []
      : [{ ...fieldUpdate, status: fieldUpdate.status }],
  );
  const isSilentUpdate =
    !hasText &&
    isNonEmptyArray(appliedFieldUpdates) &&
    !isNonEmptyArray(keptFieldUpdates) &&
    !reply.isStopped &&
    !isDefined(reply.error);

  return (
    <StyledReply role="status">
      {hasText && <LazyMarkdownRenderer text={reply.text} noImage />}
      {keptFieldUpdates.map((fieldUpdate, index) => (
        <SettingsFormAiKeptFieldEdit
          key={`${fieldUpdate.fieldName}-${index}`}
          label={fieldUpdate.label}
          status={fieldUpdate.status}
        />
      ))}
      {isSilentUpdate && (
        <StyledNotice isError={false}>{t`Form updated`}</StyledNotice>
      )}
      {reply.isStopped && (
        <StyledNotice isError={false}>{t`Stopped`}</StyledNotice>
      )}
      {isDefined(reply.error) && (
        <StyledNotice isError>{reply.error}</StyledNotice>
      )}
    </StyledReply>
  );
};
