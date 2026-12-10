import { t } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type SettingsFormAiForm } from 'twenty-shared/ai';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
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
    { name: 'label', label: t`Name`, type: 'TEXT', isNullable: false },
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
      ...(isNonEmptyString(update.label) && { label: update.label }),
      ...(isNonEmptyString(update.icon) && { icon: update.icon }),
    }),
});
