import { t } from '@lingui/core/macro';
import { type SettingsFormAiForm } from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import {
  type FieldMetadataType,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';

export type NewFieldSettingsFormAiValues = {
  label: string;
  icon: string | null;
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
}): SettingsFormAiIntegration => ({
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
  ],
  values: {
    label: values.label,
    icon: values.icon,
  },
  validationErrors,
  context: {
    object: {
      nameSingular: objectMetadataItem.nameSingular,
      label: objectMetadataItem.labelSingular,
    },
    fieldType,
    existingFields: objectMetadataItem.fields.map(({ name, label, type }) => ({
      name,
      label,
      type,
    })),
  },
  onUpdate: (update) =>
    onUpdate({
      ...(isDefined(update.label) && { label: update.label }),
      ...(isDefined(update.icon) && { icon: update.icon }),
    }),
});
