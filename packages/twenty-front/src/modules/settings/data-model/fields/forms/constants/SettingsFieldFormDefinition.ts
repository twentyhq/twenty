import { i18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isNonEmptyString, isString } from '@sniptt/guards';
import { type SettingsFormAiListItem } from 'twenty-shared/ai';
import { TAG_COLORS } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { toTextOrNull } from '@/settings-form-ai/utils/toTextOrNull';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { RELATION_TYPES } from '@/settings/data-model/constants/RelationTypes';
import { getFormulaFieldAiDescription } from '@/settings/data-model/fields/forms/formula/utils/getFormulaFieldAiDescription';
import { type SettingsFieldForm } from '@/settings/data-model/fields/forms/types/SettingsFieldForm';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';
import { FieldMetadataType, RelationType } from '~/generated-metadata/graphql';

export const SETTINGS_FIELD_FORM_DEFINITION = {
  label: {
    label: msg`Name`,
    ai: {
      type: 'TEXT',
      isNullable: false,
      description: doNotTranslate(
        `At most ${FIELD_NAME_MAXIMUM_LENGTH} characters.`,
      ),
      isAvailable: ({ isLabelEditable }) => isLabelEditable,
    },
  },
  icon: {
    label: msg`Icon`,
    ai: {
      type: 'ICON',
      isNullable: false,
      toAiValue: toTextOrNull,
      fromAiValue: (icon) => toTextOrNull(icon) ?? undefined,
    },
  },
  description: {
    label: msg`Description`,
    ai: {
      type: 'TEXT',
      isNullable: true,
      isAvailable: ({ isNewField }) => !isNewField,
      toAiValue: toTextOrNull,
      fromAiValue: (description) => toTextOrNull(description) ?? '',
    },
  },
  options: {
    label: msg`Options`,
    ai: {
      type: 'LIST',
      isNullable: false,
      description: doNotTranslate(
        'The choices people pick from, in the order they show. Short, distinct labels; pick colors by meaning when it helps.',
      ),
      itemColors: TAG_COLORS,
      isAvailable: ({ hasOptions }) => hasOptions,
      toAiValue: (options) => options,
      fromAiValue: (options) =>
        Array.isArray(options) && isNonEmptyArray(options)
          ? options.filter(
              (option): option is SettingsFormAiListItem => !isString(option),
            )
          : undefined,
    },
  },
  formula: {
    label: msg`Formula`,
    ai: {
      type: 'TEXT',
      isNullable: true,
      getDescription: getFormulaFieldAiDescription,
      isAvailable: ({ hasFormula }) => hasFormula,
    },
  },
  formulaCurrencyCode: {
    label: msg`Formula currency`,
    ai: {
      type: 'TEXT',
      isNullable: true,
      description: doNotTranslate(
        "Currency of the computed amount, required when the formula is set: a code in single quotes such as 'USD', or another field's currency code such as amount.currencyCode.",
      ),
      isAvailable: ({ hasFormula, fieldType }) =>
        hasFormula && fieldType === FieldMetadataType.CURRENCY,
    },
  },
  relationType: {
    label: msg`Relation type`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      getOptions: () =>
        Object.entries(RELATION_TYPES).map(([value, { label }]) => ({
          value,
          label: i18n._(label),
        })),
      isAvailable: ({ hasRelation }) => hasRelation,
      toAiValue: (relationType) => relationType ?? null,
      fromAiValue: (aiValue) =>
        Object.values(RelationType).find(
          (relationType) => relationType === aiValue,
        ),
    },
  },
  targetObject: {
    label: msg`Destination object`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      description: doNotTranslate('The object this field links to.'),
      getOptions: ({ relationTargetObjectMetadataItems }) =>
        relationTargetObjectMetadataItems.map(({ id, labelSingular }) => ({
          value: id,
          label: labelSingular,
        })),
      isAvailable: ({ isTargetObjectEditable }) => isTargetObjectEditable,
    },
  },
  targetFieldLabel: {
    label: msg`Name on destination`,
    ai: {
      type: 'TEXT',
      isNullable: false,
      description: doNotTranslate(
        `Label of the opposite field on the target object. At most ${FIELD_NAME_MAXIMUM_LENGTH} characters.`,
      ),
      isAvailable: ({ hasRelation }) => hasRelation,
      fromAiValue: (targetFieldLabel) =>
        isNonEmptyString(targetFieldLabel)
          ? targetFieldLabel.slice(0, FIELD_NAME_MAXIMUM_LENGTH)
          : undefined,
    },
  },
  iconOnDestination: {
    label: msg`Icon on destination`,
    ai: {
      type: 'ICON',
      isNullable: false,
      description: doNotTranslate('Icon of the opposite field.'),
      isAvailable: ({ hasRelation }) => hasRelation,
    },
  },
  name: {
    label: msg`API Name`,
    ai: 'NOT_FILLED',
  },
  isLabelSyncedWithName: {
    label: msg`Synchronize Field Label and API Name`,
    ai: 'NOT_FILLED',
  },
  isUnique: {
    label: msg`Unique`,
    ai: 'NOT_FILLED',
  },
  formulaEvaluation: {
    label: msg`Compute the value`,
    ai: 'NOT_FILLED',
  },
} as const satisfies SettingsFormDefinition<SettingsFieldForm>;
