import { t } from '@lingui/core/macro';
import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
  type SettingsFormAiValue,
} from 'twenty-shared/ai';
import { TAG_COLORS } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type FieldMetadataFormulaEvaluation } from 'twenty-shared/types';
import {
  isDefined,
  isFieldMetadataOptionActive,
  isFormulaFieldMetadataType,
} from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { convertSettingsFormAiListToSelectOptions } from '@/settings/data-model/fields/forms/select/utils/convertSettingsFormAiListToSelectOptions';
import {
  FieldMetadataType,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';

export type NewFieldSettingsFormAiValues = {
  label: string;
  icon: string | null;
  options?: FieldMetadataItemOption[];
  formula?: string;
  formulaCurrencyCode?: string;
  formulaEvaluation?: FieldMetadataFormulaEvaluation;
};

const SELECT_FIELD_TYPES: FieldMetadataType[] = [
  FieldMetadataType.SELECT,
  FieldMetadataType.MULTI_SELECT,
];

const FORMULA_RETURN_DESCRIPTIONS: Partial<Record<FieldMetadataType, string>> =
  {
    [FieldMetadataType.SELECT]:
      "Must return the value of one of the options, in single quotes. An option's value is its label in upper case with underscores, e.g. 'IN_PROGRESS' for In progress.",
    [FieldMetadataType.RATING]: 'Must return a number from 1 to 5.',
    [FieldMetadataType.CURRENCY]:
      'Returns the amount in micros: 1 unit is 1,000,000.',
  };

const getFormulaEditableFields = (
  fieldType: FieldMetadataType,
): SettingsFormAiEditableField[] => [
  {
    name: 'formula',
    label: t`Formula`,
    description: doNotTranslate(
      [
        'Computes the field from other fields of the record. Null when people enter the value by hand.',
        FORMULA_RETURN_DESCRIPTIONS[fieldType],
      ]
        .filter(isDefined)
        .join(' '),
    ),
    type: 'TEXT',
    isNullable: true,
  },
  ...(fieldType === FieldMetadataType.CURRENCY
    ? [
        {
          name: 'formulaCurrencyCode',
          label: t`Formula currency`,
          description: doNotTranslate(
            "Currency of the computed amount: a code in single quotes such as 'USD', or another field's currency code such as amount.currencyCode.",
          ),
          type: 'TEXT' as const,
          isNullable: true,
        },
      ]
    : []),
];

const toFormulaExpression = (value: SettingsFormAiValue | undefined) =>
  isString(value) ? value : '';

export const buildNewFieldSettingsFormAiIntegration = ({
  objectMetadataItem,
  fieldType,
  values,
  validationErrors,
  isAggregatingFormulaExpression,
  onUpdate,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelSingular' | 'fields'
  >;
  fieldType: FieldMetadataType;
  values: NewFieldSettingsFormAiValues;
  validationErrors: SettingsFormAiForm['validationErrors'];
  isAggregatingFormulaExpression: (expression: string) => boolean;
  onUpdate: (update: Partial<NewFieldSettingsFormAiValues>) => void;
}): SettingsFormAiIntegration => {
  const currentOptions = SELECT_FIELD_TYPES.includes(fieldType)
    ? values.options
    : undefined;
  const hasFormula = isFormulaFieldMetadataType(fieldType);
  const hasFormulaCurrencyCode =
    hasFormula && fieldType === FieldMetadataType.CURRENCY;

  return {
    formType: SettingsFormAiFormType.FIELD,
    examplePrompt: t`What should this field hold?`,
    editableFields: [
      {
        name: 'label',
        label: t`Name`,
        description: doNotTranslate(
          `At most ${FIELD_NAME_MAXIMUM_LENGTH} characters.`,
        ),
        type: 'TEXT',
        isNullable: false,
      },
      { name: 'icon', label: t`Icon`, type: 'ICON', isNullable: false },
      ...(isDefined(currentOptions)
        ? [
            {
              name: 'options',
              label: t`Options`,
              description: doNotTranslate(
                'The choices people pick from, in the order they show. Short, distinct labels; pick colors by meaning when it helps.',
              ),
              type: 'LIST' as const,
              isNullable: false,
              itemColors: [...TAG_COLORS],
            },
          ]
        : []),
      ...(hasFormula ? getFormulaEditableFields(fieldType) : []),
    ],
    values: {
      label: values.label,
      icon: values.icon,
      ...(isDefined(currentOptions) && {
        options: currentOptions
          .filter(isFieldMetadataOptionActive)
          .map(({ label, color }) => ({ label, color })),
      }),
      ...(hasFormula && {
        formula: isNonEmptyString(values.formula) ? values.formula : null,
      }),
      ...(hasFormulaCurrencyCode && {
        formulaCurrencyCode: isNonEmptyString(values.formulaCurrencyCode)
          ? values.formulaCurrencyCode
          : null,
      }),
    },
    validationErrors,
    context: {
      object: {
        nameSingular: objectMetadataItem.nameSingular,
        label: objectMetadataItem.labelSingular,
      },
      fieldType,
      existingFields: objectMetadataItem.fields.map(
        ({ name, label, type }) => ({
          name,
          label,
          type,
        }),
      ),
    },
    onUpdate: (update) => {
      const formulaUpdate: Pick<
        NewFieldSettingsFormAiValues,
        'formula' | 'formulaCurrencyCode'
      > = {
        ...(hasFormula &&
          'formula' in update && {
            formula: toFormulaExpression(update.formula),
          }),
        ...(hasFormulaCurrencyCode &&
          'formulaCurrencyCode' in update && {
            formulaCurrencyCode: toFormulaExpression(
              update.formulaCurrencyCode,
            ),
          }),
      };

      onUpdate({
        ...(isString(update.label) && { label: update.label }),
        ...(isString(update.icon) && { icon: update.icon }),
        ...(Array.isArray(update.options) &&
          isDefined(currentOptions) && {
            options: convertSettingsFormAiListToSelectOptions({
              items: update.options,
              currentOptions,
            }),
          }),
        ...formulaUpdate,
        ...([formulaUpdate.formula, formulaUpdate.formulaCurrencyCode]
          .filter(isNonEmptyString)
          .some((expression) => isAggregatingFormulaExpression(expression)) && {
          formulaEvaluation: 'STORED' as const,
        }),
      });
    },
  };
};
