import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type CompositeSubFieldConfig } from '@/settings/data-model/constants/SettingsCompositeFieldTypeConfigs';
import { getFieldMetadataItemCategories } from '@/object-metadata/utils/getFieldMetadataItemCategories';

export const isCompositeSubFieldAvailableForField = ({
  subField,
  fieldMetadataItem,
}: {
  subField: Pick<CompositeSubFieldConfig<unknown>, 'isImportable'> & {
    isCategorySubField?: boolean;
  };
  fieldMetadataItem: Pick<FieldMetadataItem, 'type' | 'settings'>;
}) =>
  subField.isCategorySubField !== true ||
  getFieldMetadataItemCategories(fieldMetadataItem).length > 0;
