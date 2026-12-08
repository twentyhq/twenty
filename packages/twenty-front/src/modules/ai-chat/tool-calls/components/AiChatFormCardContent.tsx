import { useContext } from 'react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString, isObject } from '@sniptt/guards';
import { type RequestFormField } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { IconForms } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { useTheme } from 'twenty-ui/theme';

import { AiChatToolCallRequestStackContext } from '@/ai-chat/tool-calls/contexts/AiChatToolCallRequestStackContext';
import { AiChatFormFields } from '@/ai-chat/tool-calls/components/AiChatFormFields';
import { isFieldValueEmpty } from '@/object-record/record-field/ui/utils/isFieldValueEmpty';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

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
  const { pager } = useContext(AiChatToolCallRequestStackContext);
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
    <ApprovalCard
      title={
        <OverflowingTextWithTooltip
          text={title ?? t`Form`}
          tooltipDelay={TooltipDelay.shortDelay}
          isTooltipMultiline
        />
      }
      icon={<IconForms size={theme.icon.size.md} />}
      headerAction={pager}
      hint={
        prefilledCount > 0
          ? t`${prefilledCount} of ${fieldCount} fields prefilled`
          : undefined
      }
      actions={
        <>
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
        </>
      }
    >
      <AiChatFormFields
        fields={fields}
        values={fieldValues}
        readonly={isSubmitting}
        onFieldChange={onFieldChange}
        onError={onError}
      />
    </ApprovalCard>
  );
};
