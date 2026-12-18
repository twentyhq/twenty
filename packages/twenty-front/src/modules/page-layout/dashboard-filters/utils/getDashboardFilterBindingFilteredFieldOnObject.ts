import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getDashboardFilterBindingFilteredField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterBindingFilteredField';
import { type PageLayoutFilterBinding } from '~/generated-metadata/graphql';

export const getDashboardFilterBindingFilteredFieldOnObject = <
  TFieldMetadataItem extends Pick<
    FieldMetadataItem,
    'objectMetadataId' | 'isActive' | 'relation'
  >,
>({
  bindingField,
  objectMetadataId,
  fieldMetadataItemByIdMap,
}: {
  bindingField: Pick<
    PageLayoutFilterBinding,
    'fieldMetadataId' | 'relationTargetFieldMetadataId'
  >;
  objectMetadataId: string;
  fieldMetadataItemByIdMap: Map<string, TFieldMetadataItem>;
}): TFieldMetadataItem | undefined =>
  fieldMetadataItemByIdMap.get(bindingField.fieldMetadataId)
    ?.objectMetadataId === objectMetadataId
    ? getDashboardFilterBindingFilteredField({
        bindingField,
        fieldMetadataItemByIdMap,
      })
    : undefined;
