import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString, isObject } from '@sniptt/guards';
import { type RequestFormField } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';
import { IconForms } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { useTheme } from 'twenty-ui/theme';

import { AgentFormFields } from '@/ai-chat/tool-calls/components/AgentFormFields';
import { isFieldValueEmpty } from '@/object-record/record-field/ui/utils/isFieldValueEmpty';

type AgentFormCardContentProps = {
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

export const AgentFormCardContent = ({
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
}: AgentFormCardContentProps) => {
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
    <ApprovalCard
      title={title ?? t`Form`}
      icon={<IconForms size={theme.icon.size.md} />}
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
      <AgentFormFields
        fields={fields}
        values={fieldValues}
        readonly={isSubmitting}
        onFieldChange={onFieldChange}
        onError={onError}
      />
    </ApprovalCard>
  );
};
