import { i18n } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { doNotTranslate } from 'twenty-shared/i18n';

import { SETTINGS_OBJECT_INDEX_TYPE_LABELS } from '@/settings/data-model/indexes/forms/constants/SettingsObjectIndexTypeLabels';
import { type SettingsObjectIndexForm } from '@/settings/data-model/indexes/forms/types/SettingsObjectIndexForm';
import { buildIndexableSelectOptions } from '@/settings/data-model/indexes/utils/buildIndexableSelectOptions';
import { decodeIndexableOptionValue } from '@/settings/data-model/indexes/utils/decodeIndexableOptionValue';
import { encodeIndexableOptionValue } from '@/settings/data-model/indexes/utils/encodeIndexableOptionValue';
import { type SettingsFormDefinition } from '@/settings/types/SettingsFormDefinition';
import { IndexType } from '~/generated-metadata/graphql';

export const SETTINGS_OBJECT_INDEX_FORM_DEFINITION = {
  fields: {
    label: msg`Fields`,
    ai: {
      type: 'MULTI_SELECT',
      isNullable: false,
      description: doNotTranslate('The columns of the index.'),
      getOptions: ({ indexableFields }) =>
        buildIndexableSelectOptions({
          indexableFields,
          getIcon: () => undefined,
        })
          .filter(({ disabled }) => !disabled)
          .map(({ value, label }) => ({ value, label })),
      toAiValue: (fields) =>
        fields.map(({ fieldMetadataId, subFieldName }) =>
          encodeIndexableOptionValue(fieldMetadataId, subFieldName),
        ),
      fromAiValue: (optionValues) =>
        Array.isArray(optionValues)
          ? [...new Set(optionValues.filter(isString))].map(
              decodeIndexableOptionValue,
            )
          : undefined,
    },
  },
  indexType: {
    label: msg`Type`,
    ai: {
      type: 'SELECT',
      isNullable: false,
      getOptions: () =>
        Object.values(IndexType).map((indexType) => ({
          value: indexType,
          label: i18n._(SETTINGS_OBJECT_INDEX_TYPE_LABELS[indexType]),
        })),
      toAiValue: (indexType) => indexType,
      fromAiValue: (aiValue) =>
        Object.values(IndexType).find((indexType) => indexType === aiValue),
    },
  },
} as const satisfies SettingsFormDefinition<SettingsObjectIndexForm>;
