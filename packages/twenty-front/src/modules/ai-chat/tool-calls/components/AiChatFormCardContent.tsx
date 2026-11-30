import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString, isObject } from '@sniptt/guards';
import { type RequestFormField } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { IconForms } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { AiChatFormFields } from '@/ai-chat/tool-calls/components/AiChatFormFields';
import { StyledAiChatAskCard } from '@/ai-chat/tool-calls/components/StyledAiChatAskCard';
import { StyledAiChatAskCardFooter } from '@/ai-chat/tool-calls/components/StyledAiChatAskCardFooter';
import { StyledAiChatAskCardHint } from '@/ai-chat/tool-calls/components/StyledAiChatAskCardHint';
import { StyledAiChatToolCallApprovalCardBody } from '@/ai-chat/tool-calls/components/StyledAiChatToolCallApprovalCardBody';
import { isFieldValueEmpty } from '@/object-record/record-field/ui/utils/isFieldValueEmpty';

const StyledHeader = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[2]};
  min-height: ${themeCssVariables.spacing[6]};
  padding-left: ${themeCssVariables.spacing[1]};
`;

type AiChatFormCardContentProps = {
  fields: RequestFormField[];
  defaultValues?: Record<string, unknown>;
  values?: Record<string, unknown>;
  title?: string;
  isSubmitting?: boolean;
  isSubmitDisabled?: boolean;
  onFieldChange: (fieldChange: { fieldName: string; value: unknown }) => void;
  onError: (error: string | undefined) => void;
  onSubmit: () => void;
  onSkip?: () => void;
};

export const AiChatFormCardContent = ({
  fields,
  defaultValues,
  values,
  title,
  isSubmitting = false,
  isSubmitDisabled = false,
  onFieldChange,
  onError,
  onSubmit,
  onSkip,
}: AiChatFormCardContentProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const prefilledCount = fields.filter(({ name, type }) => {
    const value = defaultValues?.[name];

    if (type === 'RECORD') {
      return isObject(value) && 'id' in value && isNonEmptyString(value.id);
    }

    return !isFieldValueEmpty({ fieldDefinition: { type }, fieldValue: value });
  }).length;
  const fieldCount = fields.length;
  const fieldValues = { ...defaultValues, ...values };

  return (
    <StyledAiChatAskCard isPadded>
      <StyledHeader>
        <IconForms
          size={theme.icon.size.md}
          color={themeCssVariables.font.color.secondary}
        />
        {title ?? t`Form`}
      </StyledHeader>
      <StyledAiChatToolCallApprovalCardBody>
        <AiChatFormFields
          fields={fields}
          values={fieldValues}
          readonly={isSubmitting}
          onFieldChange={onFieldChange}
          onError={onError}
        />
      </StyledAiChatToolCallApprovalCardBody>
      <StyledAiChatAskCardFooter>
        {prefilledCount > 0 && (
          <StyledAiChatAskCardHint>
            {t`${prefilledCount} of ${fieldCount} fields prefilled`}
          </StyledAiChatAskCardHint>
        )}
        {isDefined(onSkip) && (
          <Button size="sm" disabled={isSubmitting} onClick={onSkip}>
            {t`Skip`}
          </Button>
        )}
        <Button
          size="sm"
          variant="solid"
          color="accent"
          disabled={isSubmitting || isSubmitDisabled}
          loading={isSubmitting}
          onClick={onSubmit}
        >
          {t`Submit`}
        </Button>
      </StyledAiChatAskCardFooter>
    </StyledAiChatAskCard>
  );
};
