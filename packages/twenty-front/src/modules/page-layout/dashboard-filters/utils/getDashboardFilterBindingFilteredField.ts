import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { isDefined } from 'twenty-shared/utils';
import {
  type PageLayoutFilterBinding,
  RelationType,
} from '~/generated-metadata/graphql';

export const getDashboardFilterBindingFilteredField = <
  TFieldMetadataItem extends Pick<FieldMetadataItem, 'isActive' | 'relation'>,
>({
  bindingField,
  fieldMetadataItemByIdMap,
}: {
  bindingField: Pick<
    PageLayoutFilterBinding,
    'fieldMetadataId' | 'relationTargetFieldMetadataId'
  >;
  fieldMetadataItemByIdMap: Map<string, TFieldMetadataItem>;
}): TFieldMetadataItem | undefined => {
  const fieldMetadataItem = fieldMetadataItemByIdMap.get(
    bindingField.fieldMetadataId,
  );

  if (!isDefined(fieldMetadataItem) || !fieldMetadataItem.isActive) {
    return undefined;
  }

  if (!isDefined(bindingField.relationTargetFieldMetadataId)) {
    return fieldMetadataItem;
  }

  const relationTargetFieldMetadataItem =
    fieldMetadataItem.relation?.type === RelationType.MANY_TO_ONE
      ? fieldMetadataItemByIdMap.get(bindingField.relationTargetFieldMetadataId)
      : undefined;

  return relationTargetFieldMetadataItem?.isActive
    ? relationTargetFieldMetadataItem
    : undefined;
};
