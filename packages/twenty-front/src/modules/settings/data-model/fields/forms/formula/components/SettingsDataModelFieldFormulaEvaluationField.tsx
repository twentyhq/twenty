import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useMemo } from 'react';
import { useFormContext, useWatch } from 'react-hook-form';
import { type FieldMetadataFormulaEvaluation } from 'twenty-shared/types';
import { isFormulaExpressionComputableOnWrite } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconDatabase } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { buildFormulaFieldEditorInputs } from '@/settings/data-model/fields/forms/formula/utils/buildFormulaFieldEditorInputs';
import { getFormulaExpressionEvaluation } from '@/settings/data-model/fields/forms/formula/utils/getFormulaExpressionEvaluation';
import { Select } from '@/ui/input/components/Select';

type SettingsDataModelFieldFormulaEvaluationFieldProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  existingFieldMetadataId?: string;
};

export const SettingsDataModelFieldFormulaEvaluationField = ({
  objectMetadataItem,
  existingFieldMetadataId,
}: SettingsDataModelFieldFormulaEvaluationFieldProps) => {
  const { t } = useLingui();
  const { control, setValue, trigger } =
    useFormContext<SettingsDataModelFieldFormulaFormValues>();
  const [formula, formulaCurrencyCode, formulaEvaluation] = useWatch({
    control,
    name: ['formula', 'formulaCurrencyCode', 'formulaEvaluation'],
  });
  const { objectMetadataItems } = useObjectMetadataItems();

  const { fields } = useMemo(
    () =>
      buildFormulaFieldEditorInputs({
        objectMetadataItem,
        objectMetadataItems,
        fieldMetadataId: existingFieldMetadataId,
      }),
    [objectMetadataItem, objectMetadataItems, existingFieldMetadataId],
  );

  if (!isNonEmptyString(formula)) {
    return null;
  }

  const expressions = [formula, formulaCurrencyCode].filter(isNonEmptyString);
  const isAggregating = expressions.some(
    (expression) =>
      getFormulaExpressionEvaluation({ expression, fields }) === 'STORED',
  );
  const canBeComputedOnSave = expressions.every((expression) =>
    isFormulaExpressionComputableOnWrite({ expression, fields }),
  );
  const evaluation: FieldMetadataFormulaEvaluation = isAggregating
    ? 'STORED'
    : (formulaEvaluation ?? 'QUERY_TIME');

  const descriptionByEvaluation: Record<
    FieldMetadataFormulaEvaluation,
    string
  > = {
    QUERY_TIME: t`Always up to date, but automations, webhooks and other formulas cannot read it`,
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
      disabled: !canBeComputedOnSave,
      description: canBeComputedOnSave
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
    void trigger(['formula', 'formulaCurrencyCode']);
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
          title={t`Compute the value`}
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
