import { t } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { type SettingsFormAiForm } from 'twenty-shared/ai';
import { TAG_COLORS } from 'twenty-shared/constants';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isFieldMetadataOptionActive } from 'twenty-shared/utils';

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
};

const SELECT_FIELD_TYPES: FieldMetadataType[] = [
  FieldMetadataType.SELECT,
  FieldMetadataType.MULTI_SELECT,
];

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
    ],
    values: {
      label: values.label,
      icon: values.icon,
      ...(isDefined(currentOptions) && {
        options: currentOptions
          .filter(isFieldMetadataOptionActive)
          .map(({ label, color }) => ({ label, color })),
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
    onUpdate: (update) =>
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
      }),
  };
};
