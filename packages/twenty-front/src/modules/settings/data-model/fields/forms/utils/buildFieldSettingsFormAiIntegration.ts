import { i18n } from '@lingui/core';
import { t } from '@lingui/core/macro';
import { isNonEmptyString, isNull, isString } from '@sniptt/guards';
import {
  type SettingsFormAiEditableField,
  type SettingsFormAiForm,
  type SettingsFormAiListItem,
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
import {
  type FieldMetadataItem,
  type FieldMetadataItemOption,
} from '@/object-metadata/types/FieldMetadataItem';
import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { isObjectMetadataEligibleAsRelationTarget } from '@/object-metadata/utils/isObjectMetadataEligibleAsRelationTarget';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { RELATION_TYPES } from '@/settings/data-model/constants/RelationTypes';
import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { type SettingsDataModelFieldMorphRelationFormValues } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationForm';
import { convertSettingsFormAiListToSelectOptions } from '@/settings/data-model/fields/forms/select/utils/convertSettingsFormAiListToSelectOptions';
import {
  getFieldTypeSettingsFormAi,
  type FieldTypeSettingsFormAiValues,
} from '@/settings/data-model/fields/forms/utils/getFieldTypeSettingsFormAi';
import { isFieldLabelEditable } from '@/settings/data-model/fields/forms/utils/isFieldLabelEditable';
import { isSelectOptionDefaultValue } from '@/settings/data-model/utils/isSelectOptionDefaultValue';
import {
  FieldMetadataType,
  RelationType,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';

type FieldBaseSettingsFormAiValues = {
  label: string;
  icon: string | null;
  description?: string | null;
};

type FieldSelectSettingsFormAiValues = {
  options?: FieldMetadataItemOption[];
};

type FieldFormulaSettingsFormAiValues = Pick<
  SettingsDataModelFieldFormulaFormValues,
  'formula' | 'formulaCurrencyCode'
>;

type FieldRelationSettingsFormAiValues = Partial<
  Pick<
    SettingsDataModelFieldMorphRelationFormValues,
    | 'relationType'
    | 'morphRelationObjectMetadataIds'
    | 'targetFieldLabel'
    | 'iconOnDestination'
  >
>;

export type FieldSettingsFormAiValues = FieldBaseSettingsFormAiValues &
  FieldSelectSettingsFormAiValues &
  FieldFormulaSettingsFormAiValues &
  FieldRelationSettingsFormAiValues &
  FieldTypeSettingsFormAiValues;

type ExistingFieldMetadataItem = Pick<
  FieldMetadataItem,
  'id' | 'name' | 'options'
> & { isCustom: boolean };

type WorkspaceObjectMetadataItem = Pick<
  EnrichedObjectMetadataItem,
  'id' | 'labelSingular' | 'isRemote'
>;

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

const getRelationEditableFields = ({
  relationTargetObjectMetadataItems,
  isTargetObjectEditable,
}: {
  relationTargetObjectMetadataItems: WorkspaceObjectMetadataItem[];
  isTargetObjectEditable: boolean;
}): SettingsFormAiEditableField[] => [
  {
    name: 'relationType',
    label: t`Relation type`,
    type: 'SELECT',
    isNullable: false,
    options: Object.entries(RELATION_TYPES).map(([value, { label }]) => ({
      value,
      label: i18n._(label),
    })),
  },
  ...(isTargetObjectEditable
    ? [
        {
          name: 'targetObject',
          label: t`Destination object`,
          description: doNotTranslate('The object this field links to.'),
          type: 'SELECT' as const,
          isNullable: false,
          options: relationTargetObjectMetadataItems.map(
            ({ id, labelSingular }) => ({ value: id, label: labelSingular }),
          ),
        },
      ]
    : []),
  {
    name: 'targetFieldLabel',
    label: t`Name on destination`,
    description: doNotTranslate(
      `Label of the opposite field on the target object. At most ${FIELD_NAME_MAXIMUM_LENGTH} characters.`,
    ),
    type: 'TEXT',
    isNullable: false,
  },
  {
    name: 'iconOnDestination',
    label: t`Icon on destination`,
    description: doNotTranslate('Icon of the opposite field.'),
    type: 'ICON',
    isNullable: false,
  },
];

const toTextValue = (value: SettingsFormAiValue | undefined) => {
  if (isNull(value)) {
    return '';
  }

  return isString(value) ? value : undefined;
};

export const buildFieldSettingsFormAiIntegration = ({
  objectMetadataItem,
  objectMetadataItems,
  existingFieldMetadataItem,
  fieldType,
  values,
  validationErrors,
  onUpdate,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelSingular' | 'fields'
  >;
  objectMetadataItems: WorkspaceObjectMetadataItem[];
  existingFieldMetadataItem?: ExistingFieldMetadataItem;
  fieldType: FieldMetadataType;
  values: FieldSettingsFormAiValues;
  validationErrors: SettingsFormAiForm['validationErrors'];
  onUpdate: (update: Partial<FieldSettingsFormAiValues>) => void;
}): SettingsFormAiIntegration => {
  const isNewField = !isDefined(existingFieldMetadataItem);
  const isLabelEditable =
    isNewField ||
    isFieldLabelEditable({
      isCustomField: existingFieldMetadataItem.isCustom,
      fieldType,
    });
  const currentOptions = SELECT_FIELD_TYPES.includes(fieldType)
    ? values.options
    : undefined;
  const isDefaultOptionValue = (
    optionValue: FieldMetadataItemOption['value'],
  ) =>
    isSelectOptionDefaultValue(optionValue, {
      type: fieldType,
      defaultValue: values.defaultValue,
    });
  const savedOptionIds = new Set(
    existingFieldMetadataItem?.options?.map(({ id }) => id),
  );
  const referencedOptionIds = new Set(
    (currentOptions ?? [])
      .filter(
        ({ id, value }) =>
          savedOptionIds.has(id) || isDefaultOptionValue(value),
      )
      .map(({ id }) => id),
  );
  const activeOptions = (currentOptions ?? []).filter(
    isFieldMetadataOptionActive,
  );
  const hasFormula =
    isFormulaFieldMetadataType(fieldType) &&
    (isNewField || existingFieldMetadataItem.isCustom);
  const hasFormulaCurrencyCode =
    hasFormula && fieldType === FieldMetadataType.CURRENCY;
  const hasRelation =
    isNewField && fieldType === FieldMetadataType.MORPH_RELATION;
  const relationTargetObjectMetadataItems = hasRelation
    ? objectMetadataItems.filter(isObjectMetadataEligibleAsRelationTarget)
    : [];
  const targetObjectMetadataIds = values.morphRelationObjectMetadataIds ?? [];
  const isTargetObjectEditable =
    hasRelation && targetObjectMetadataIds.length <= 1;
  const typeSettingsFormAi = getFieldTypeSettingsFormAi({
    fieldType,
    values,
  });

  return {
    formType: SettingsFormAiFormType.FIELD,
    examplePrompt: isNewField
      ? t`What should this field hold?`
      : t`What should change on this field?`,
    editableFields: [
      ...(isLabelEditable
        ? [
            {
              name: 'label',
              label: t`Name`,
              description: doNotTranslate(
                `At most ${FIELD_NAME_MAXIMUM_LENGTH} characters.`,
              ),
              type: 'TEXT' as const,
              isNullable: false,
            },
          ]
        : []),
      { name: 'icon', label: t`Icon`, type: 'ICON', isNullable: false },
      ...(isNewField
        ? []
        : [
            {
              name: 'description',
              label: t`Description`,
              type: 'TEXT' as const,
              isNullable: true,
            },
          ]),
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
      ...(hasRelation
        ? getRelationEditableFields({
            relationTargetObjectMetadataItems,
            isTargetObjectEditable,
          })
        : []),
      ...(typeSettingsFormAi?.editableFields ?? []),
    ],
    values: {
      ...(isLabelEditable && { label: values.label }),
      icon: values.icon,
      ...(!isNewField && { description: values.description ?? null }),
      ...(isDefined(currentOptions) && {
        options: activeOptions.map(({ id, label, value, color }) => ({
          label,
          ...(referencedOptionIds.has(id) && { value }),
          color,
        })),
      }),
      ...(hasFormula && {
        formula: isNonEmptyString(values.formula) ? values.formula : null,
      }),
      ...(hasFormulaCurrencyCode && {
        formulaCurrencyCode: isNonEmptyString(values.formulaCurrencyCode)
          ? values.formulaCurrencyCode
          : null,
      }),
      ...(hasRelation && {
        relationType: values.relationType ?? null,
        targetFieldLabel: values.targetFieldLabel ?? null,
        iconOnDestination: values.iconOnDestination ?? null,
      }),
      ...(isTargetObjectEditable && {
        targetObject: targetObjectMetadataIds[0] ?? null,
      }),
      ...typeSettingsFormAi?.values,
    },
    validationErrors,
    context: {
      object: {
        nameSingular: objectMetadataItem.nameSingular,
        label: objectMetadataItem.labelSingular,
      },
      fieldType,
      existingFieldName: existingFieldMetadataItem?.name,
      otherFields: objectMetadataItem.fields
        .filter(({ id }) => id !== existingFieldMetadataItem?.id)
        .map(({ name, label, type }) => ({ name, label, type })),
    },
    isValueAccepted: (fieldName, update) =>
      fieldName === 'options'
        ? Array.isArray(update.options) && isNonEmptyArray(update.options)
        : (typeSettingsFormAi?.isValueAccepted?.(fieldName, update) ?? true),
    onUpdate: (update) => {
      const description = toTextValue(update.description);
      const formula = toTextValue(update.formula);
      const formulaCurrencyCode = toTextValue(update.formulaCurrencyCode);
      const relationType = Object.values(RelationType).find(
        (type) => type === update.relationType,
      );
      const targetObjectMetadataItem = relationTargetObjectMetadataItems.find(
        ({ id }) => id === update.targetObject,
      );

      onUpdate({
        ...(isLabelEditable &&
          isString(update.label) && { label: update.label }),
        ...(isString(update.icon) && { icon: update.icon }),
        ...(!isNewField && isDefined(description) && { description }),
        ...(Array.isArray(update.options) &&
          isDefined(currentOptions) && {
            options: convertSettingsFormAiListToSelectOptions({
              items: update.options.filter(
                (item): item is SettingsFormAiListItem => !isString(item),
              ),
              currentOptions,
              nonRemovableOptionIds: referencedOptionIds,
              isDefaultOptionValue,
            }),
          }),
        ...(hasFormula && isDefined(formula) && { formula }),
        ...(hasFormulaCurrencyCode &&
          isDefined(formulaCurrencyCode) && { formulaCurrencyCode }),
        ...(hasRelation && isDefined(relationType) && { relationType }),
        ...(isTargetObjectEditable &&
          isDefined(targetObjectMetadataItem) && {
            morphRelationObjectMetadataIds: [targetObjectMetadataItem.id],
          }),
        ...(hasRelation &&
          isString(update.targetFieldLabel) && {
            targetFieldLabel: update.targetFieldLabel.slice(
              0,
              FIELD_NAME_MAXIMUM_LENGTH,
            ),
          }),
        ...(hasRelation &&
          isString(update.iconOnDestination) && {
            iconOnDestination: update.iconOnDestination,
          }),
        ...typeSettingsFormAi?.toFormValues(update),
      });
    },
  };
};
