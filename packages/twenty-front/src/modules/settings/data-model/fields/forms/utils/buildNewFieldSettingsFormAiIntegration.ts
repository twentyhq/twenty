import { t } from '@lingui/core/macro';
import { isNonEmptyString, isNull, isString } from '@sniptt/guards';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
  type SettingsFormAiValue,
} from 'twenty-shared/ai';
import { TAG_COLORS } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  isDefined,
  isFieldMetadataOptionActive,
  isFormulaFieldMetadataType,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { convertSettingsFormAiListToSelectOptions } from '@/settings/data-model/fields/forms/select/utils/convertSettingsFormAiListToSelectOptions';
import {
  FieldMetadataType,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';

type NewFieldBaseSettingsFormAiValues = {
  label: string;
  icon: string | null;
};

type NewFieldSelectSettingsFormAiValues = {
  options?: FieldMetadataItemOption[];
};

type NewFieldFormulaSettingsFormAiValues = Pick<
  SettingsDataModelFieldFormulaFormValues,
  'formula' | 'formulaCurrencyCode'
>;

export type NewFieldSettingsFormAiValues = NewFieldBaseSettingsFormAiValues &
  NewFieldSelectSettingsFormAiValues &
  NewFieldFormulaSettingsFormAiValues;

const SELECT_FIELD_TYPES: FieldMetadataType[] = [
  FieldMetadataType.SELECT,
  FieldMetadataType.MULTI_SELECT,
];

const getCurrentOptionValuesDescription = (
  activeOptions: FieldMetadataItemOption[],
) => {
  if (!isNonEmptyArray(activeOptions)) {
    return undefined;
  }

  const optionValues = activeOptions
    .map(({ label, value }) => doNotTranslate(`'${value}' for ${label}`))
    .join(', ');

  return doNotTranslate(`Current option values: ${optionValues}.`);
};

const OPTION_VALUE_EXAMPLE_LABELS = [
  doNotTranslate('In progress'),
  doNotTranslate('2nd round'),
];

const getNewOptionValueDescription = () => {
  const examples = OPTION_VALUE_EXAMPLE_LABELS.map((label) =>
    doNotTranslate(`'${computeOptionValueFromLabel(label)}' for ${label}`),
  ).join(' and ');

  return doNotTranslate(
    `A new option's value comes from its label: transliterated without accents, in upper case, with every run of other characters as one underscore, and OPT before a leading digit, e.g. ${examples}.`,
  );
};

const getFormulaReturnDescription = ({
  fieldType,
  activeOptions,
}: {
  fieldType: FieldMetadataType;
  activeOptions: FieldMetadataItemOption[];
}) => {
  switch (fieldType) {
    case FieldMetadataType.SELECT:
      return [
        doNotTranslate(
          'Must return the value of one of the options, in single quotes.',
        ),
        getCurrentOptionValuesDescription(activeOptions),
        getNewOptionValueDescription(),
      ]
        .filter(isDefined)
        .join(' ');
    case FieldMetadataType.RATING:
      return doNotTranslate('Must return a number from 1 to 5.');
    case FieldMetadataType.CURRENCY:
      return doNotTranslate(
        'Returns the amount in micros: 1 unit is 1,000,000.',
      );
    default:
      return undefined;
  }
};

const getFormulaEditableFields = ({
  fieldType,
  activeOptions,
}: {
  fieldType: FieldMetadataType;
  activeOptions: FieldMetadataItemOption[];
}): SettingsFormAiEditableField[] => {
  const formulaField: SettingsFormAiEditableField = {
    name: 'formula',
    label: t`Formula`,
    description: [
      doNotTranslate(
        'Computes the field from other fields of the record. Null when people enter the value by hand.',
      ),
      getFormulaReturnDescription({ fieldType, activeOptions }),
    ]
      .filter(isDefined)
      .join(' '),
    type: 'TEXT',
    isNullable: true,
  };

  if (fieldType !== FieldMetadataType.CURRENCY) {
    return [formulaField];
  }

  return [
    formulaField,
    {
      name: 'formulaCurrencyCode',
      label: t`Formula currency`,
      description: doNotTranslate(
        "Currency of the computed amount, required when the formula is set: a code in single quotes such as 'USD', or another field's currency code such as amount.currencyCode.",
      ),
      type: 'TEXT',
      isNullable: true,
    },
  ];
};

const toFormulaExpression = (value: SettingsFormAiValue | undefined) => {
  if (isNull(value)) {
    return '';
  }

  return isString(value) ? value : undefined;
};

export const buildNewFieldSettingsFormAiIntegration = ({
  objectMetadataItem,
  fieldType,
  values,
  validationErrors,
  onUpdate,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelSingular' | 'fields'
  >;
  fieldType: FieldMetadataType;
  values: NewFieldSettingsFormAiValues;
  validationErrors: SettingsFormAiForm['validationErrors'];
  onUpdate: (update: Partial<NewFieldSettingsFormAiValues>) => void;
}): SettingsFormAiIntegration => {
  const currentOptions = SELECT_FIELD_TYPES.includes(fieldType)
    ? values.options
    : undefined;
  const activeOptions = (currentOptions ?? []).filter(
    isFieldMetadataOptionActive,
  );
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
      ...(hasFormula
        ? getFormulaEditableFields({ fieldType, activeOptions })
        : []),
    ],
    values: {
      label: values.label,
      icon: values.icon,
      ...(isDefined(currentOptions) && {
        options: activeOptions.map(({ label, color }) => ({ label, color })),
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
      const formula = toFormulaExpression(update.formula);
      const formulaCurrencyCode = toFormulaExpression(
        update.formulaCurrencyCode,
      );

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
        ...(hasFormula && isDefined(formula) && { formula }),
        ...(hasFormulaCurrencyCode &&
          isDefined(formulaCurrencyCode) && { formulaCurrencyCode }),
      });
    },
  };
};
