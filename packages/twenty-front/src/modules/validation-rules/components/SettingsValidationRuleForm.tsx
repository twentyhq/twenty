import { SettingsFormCard } from '@/settings/components/SettingsFormCard';
import { SettingsPreviewBanner } from '@/settings/components/SettingsPreviewBanner';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { Section } from 'twenty-ui/components/layout';
import { IconAddressBook } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables } from 'twenty-ui/theme';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { Select } from '@/ui/input/components/Select';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { ValidationRuleExpressionEditor } from '@/validation-rules/components/ValidationRuleExpressionEditor';
import { SettingsValidationRuleNameForm } from '@/validation-rules/components/SettingsValidationRuleNameForm';
import { SettingsValidationRulePreview } from '@/validation-rules/components/SettingsValidationRulePreview';
import { VALIDATION_RULE_FORM_DEFINITION } from '@/validation-rules/constants/ValidationRuleFormDefinition';
import { type ValidationRuleEditorField } from '@/validation-rules/types/ValidationRuleEditorField';
import { type ValidationRuleFormValues } from '@/validation-rules/types/ValidationRuleFormValues';
import { getValidationRuleErrorFields } from '@/validation-rules/utils/getValidationRuleErrorFields';

const RECORD_LEVEL_OPTION_VALUE = 'record-level';

const StyledRow = styled.div`
  align-items: flex-end;
  display: grid;
  gap: ${themeCssVariables.spacing[4]};
  grid-template-columns: 1fr 1fr;
`;

type SettingsValidationRuleFormProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fields: ExpressionFieldDescriptor[];
  editorFields: ValidationRuleEditorField[];
  values: ValidationRuleFormValues;
  expressionEditorKey: string;
  onChange: (values: ValidationRuleFormValues) => void;
};

export const SettingsValidationRuleForm = ({
  objectMetadataItem,
  fields,
  editorFields,
  values,
  expressionEditorKey,
  onChange,
}: SettingsValidationRuleFormProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();

  const errorFieldOptions = [
    {
      label: t`Whole record`,
      value: RECORD_LEVEL_OPTION_VALUE,
      Icon: IconAddressBook,
    },
    ...getValidationRuleErrorFields({
      objectMetadataItem,
      errorFieldMetadataId: values.errorFieldMetadataId,
    }).map((field) => ({
      label: field.label,
      value: field.id,
      Icon: getIcon(field.icon),
      contextualText: field.isActive ? undefined : t`Deactivated`,
    })),
  ];

  return (
    <>
      <SettingsPreviewBanner isHeightFixed={false}>
        <SettingsValidationRulePreview
          objectMetadataItem={objectMetadataItem}
          fields={fields}
          editorFields={editorFields}
          expression={values.expression}
        />
      </SettingsPreviewBanner>
      <Section.Root>
        <Section.Header
          title={t`Name and description`}
          description={t`How this rule appears in settings.`}
        />
        <SettingsValidationRuleNameForm values={values} onChange={onChange} />
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t(VALIDATION_RULE_FORM_DEFINITION.expression.label)}
          description={t`Must be true to save. A write that makes it false is rejected.`}
        />
        <SettingsFormCard>
          <ValidationRuleExpressionEditor
            key={expressionEditorKey}
            ariaLabel={t(VALIDATION_RULE_FORM_DEFINITION.expression.label)}
            value={values.expression}
            fields={fields}
            editorFields={editorFields}
            onChange={(expression) => onChange({ ...values, expression })}
          />
        </SettingsFormCard>
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t`Error`}
          description={t`What people see when the condition is false, and where it shows.`}
        />
        <StyledRow>
          <SettingsTextInput
            instanceId="validation-rule-message"
            label={t(VALIDATION_RULE_FORM_DEFINITION.message.label)}
            placeholder={t`A won opportunity needs an amount`}
            value={values.message}
            onChange={(message) => onChange({ ...values, message })}
            fullWidth
          />
          <Select
            dropdownId="validation-rule-error-field"
            label={t(
              VALIDATION_RULE_FORM_DEFINITION.errorFieldMetadataId.label,
            )}
            fullWidth
            value={values.errorFieldMetadataId ?? RECORD_LEVEL_OPTION_VALUE}
            options={errorFieldOptions}
            onChange={(value) =>
              onChange({
                ...values,
                errorFieldMetadataId:
                  value === RECORD_LEVEL_OPTION_VALUE ? null : value,
              })
            }
          />
        </StyledRow>
      </Section.Root>
    </>
  );
};
