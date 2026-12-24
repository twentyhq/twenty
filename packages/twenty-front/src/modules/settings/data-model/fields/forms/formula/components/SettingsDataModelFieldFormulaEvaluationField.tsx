import { useLingui } from '@lingui/react/macro';
import { useFormContext } from 'react-hook-form';
import { type FieldMetadataFormulaEvaluation } from 'twenty-shared/types';
import { Section } from 'twenty-ui/components/layout';
import { IconDatabase } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';

import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { Select } from '@/ui/input/components/Select';
import { SETTINGS_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/constants/SettingsFieldFormDefinition';

type SettingsDataModelFieldFormulaEvaluationFieldProps = {
  hasFormula: boolean;
  isAggregating: boolean;
  isComputableOnSave: boolean;
  evaluation: FieldMetadataFormulaEvaluation;
};

export const SettingsDataModelFieldFormulaEvaluationField = ({
  hasFormula,
  isAggregating,
  isComputableOnSave,
  evaluation,
}: SettingsDataModelFieldFormulaEvaluationFieldProps) => {
  const { t } = useLingui();
  const { setValue } =
    useFormContext<SettingsDataModelFieldFormulaFormValues>();

  if (!hasFormula) {
    return null;
  }

  const descriptionByEvaluation: Record<
    FieldMetadataFormulaEvaluation,
    string
  > = {
    QUERY_TIME: t`Always up to date, but rules, automations, webhooks and other formulas cannot read it. Sorting and filtering by it can be slow on large objects`,
    WRITE_TIME: t`Saved with the record, so automations, webhooks and other formulas read it at once`,
    STORED: isAggregating
      ? t`Aggregates related records, so it is always updated in the background`
      : t`Updated a moment after a change, also when a related record changes`,
  };

  const options = [
    {
      value: 'QUERY_TIME' as const,
      label: t`On read`,
      disabled: isAggregating,
      description: isAggregating
        ? t`An aggregate is too costly to compute on every read`
        : undefined,
    },
    {
      value: 'WRITE_TIME' as const,
      label: t`On save`,
      disabled: !isComputableOnSave,
      description: isComputableOnSave
        ? undefined
        : t`Only for a formula that reads its own record`,
    },
    {
      value: 'STORED' as const,
      label: t`In background`,
      disabled: false,
      description: undefined,
    },
  ];

  const handleEvaluationChange = (
    selectedEvaluation: FieldMetadataFormulaEvaluation,
  ) => {
    setValue('formulaEvaluation', selectedEvaluation, { shouldDirty: true });
  };

  return (
    <Section.Root>
      <Section.Header
        title={t`Computation`}
        description={t`When the value of this formula is computed`}
      />
      <Card.Root fullWidth>
        <SettingsOptionCardContentSelect
          Icon={IconDatabase}
          title={t(SETTINGS_FIELD_FORM_DEFINITION.formulaEvaluation.label)}
          description={descriptionByEvaluation[evaluation]}
        >
          <Select<FieldMetadataFormulaEvaluation>
            selectSizeVariant="small"
            dropdownWidth={160}
            dropdownId="selectFieldFormulaEvaluation"
            value={evaluation}
            onChange={handleEvaluationChange}
            options={[
              ...options.filter(({ disabled }) => !disabled),
              ...options.filter(({ disabled }) => disabled),
            ]}
          />
        </SettingsOptionCardContentSelect>
      </Card.Root>
    </Section.Root>
  );
};
