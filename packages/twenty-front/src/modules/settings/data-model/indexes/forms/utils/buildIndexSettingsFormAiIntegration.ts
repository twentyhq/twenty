import { t } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { type SettingsFormAiForm } from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { type SettingsObjectNewIndexFormValues } from '@/settings/data-model/indexes/forms/validation-schemas/settingsObjectNewIndexFormSchema';
import { buildIndexableSelectOptions } from '@/settings/data-model/indexes/utils/buildIndexableSelectOptions';
import { decodeIndexableOptionValue } from '@/settings/data-model/indexes/utils/decodeIndexableOptionValue';
import { encodeIndexableOptionValue } from '@/settings/data-model/indexes/utils/encodeIndexableOptionValue';
import {
  IndexType,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';

export const buildIndexSettingsFormAiIntegration = ({
  objectMetadataItem,
  indexableFields,
  values,
  validationErrors,
  onUpdate,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelSingular' | 'fields' | 'indexMetadatas'
  >;
  indexableFields: FieldMetadataItem[];
  values: SettingsObjectNewIndexFormValues;
  validationErrors: SettingsFormAiForm['validationErrors'];
  onUpdate: (update: Partial<SettingsObjectNewIndexFormValues>) => void;
}): SettingsFormAiIntegration => ({
  formType: SettingsFormAiFormType.INDEX,
  examplePrompt: t`Which query should be faster?`,
  editableFields: [
    {
      name: 'fields',
      label: t`Fields`,
      description: doNotTranslate('The columns of the index.'),
      type: 'MULTI_SELECT',
      isNullable: false,
      options: buildIndexableSelectOptions({
        indexableFields,
        getIcon: () => undefined,
      })
        .filter(({ disabled }) => disabled !== true)
        .map(({ value, label }) => ({ value, label })),
    },
    {
      name: 'indexType',
      label: t`Type`,
      type: 'SELECT',
      isNullable: false,
      options: Object.values(IndexType).map((indexType) => ({
        value: indexType,
        label: indexType,
      })),
    },
  ],
  values: {
    fields: values.fields.map(({ fieldMetadataId, subFieldName }) =>
      encodeIndexableOptionValue(fieldMetadataId, subFieldName),
    ),
    indexType: values.indexType,
  },
  validationErrors,
  context: {
    object: {
      nameSingular: objectMetadataItem.nameSingular,
      label: objectMetadataItem.labelSingular,
    },
    fieldTypes: indexableFields.map(({ label, type }) => ({ label, type })),
    existingIndexes: objectMetadataItem.indexMetadatas.map(
      ({ indexType, isUnique, indexWhereClause, indexFieldMetadatas }) => ({
        indexType,
        isUnique,
        indexWhereClause,
        fields: [...indexFieldMetadatas]
          .sort((fieldA, fieldB) => fieldA.order - fieldB.order)
          .map(({ fieldMetadataId, subFieldName }) =>
            [
              objectMetadataItem.fields.find(({ id }) => id === fieldMetadataId)
                ?.label,
              subFieldName,
            ]
              .filter(isDefined)
              .join(' > '),
          ),
      }),
    ),
  },
  onUpdate: (update) => {
    const indexType = Object.values(IndexType).find(
      (type) => type === update.indexType,
    );

    onUpdate({
      ...(Array.isArray(update.fields) && {
        fields: [...new Set(update.fields.filter(isString))].map(
          decodeIndexableOptionValue,
        ),
      }),
      ...(isDefined(indexType) && { indexType }),
    });
  },
});
