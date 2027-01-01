import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import {
  type CompositeSubFieldConfig,
  SETTINGS_COMPOSITE_FIELD_TYPE_CONFIGS,
} from '@/settings/data-model/constants/SettingsCompositeFieldTypeConfigs';
import { type FieldType } from '@/settings/data-model/types/FieldType';

export const isCategoryCompositeSubField = ({
  fieldType,
  subFieldName,
}: {
  fieldType: FieldType;
  subFieldName: string | null | undefined;
}) => {
  if (!isCompositeFieldType(fieldType)) {
    return false;
  }

  const subFields: Pick<
    CompositeSubFieldConfig<Record<string, unknown>>,
    'subFieldName' | 'isCategorySubField'
  >[] = SETTINGS_COMPOSITE_FIELD_TYPE_CONFIGS[fieldType].subFields;

  return subFields.some(
    (subField) =>
      subField.subFieldName === subFieldName &&
      subField.isCategorySubField === true,
  );
};
