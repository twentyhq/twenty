import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsObjectNewIndexFormValues } from '@/settings/data-model/indexes/forms/validation-schemas/settingsObjectNewIndexFormSchema';

export type SettingsObjectIndexForm = {
  values: SettingsObjectNewIndexFormValues;
  indexableFields: FieldMetadataItem[];
};
