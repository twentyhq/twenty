import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import {
  type FieldMetadataCategoriesSettings,
  type FieldMetadataCategoryOption,
} from 'twenty-shared/types';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const getFieldMetadataItemCategories = (
  fieldMetadataItem: Pick<FieldMetadataItem, 'type' | 'settings'>,
): FieldMetadataCategoryOption[] => {
  if (
    fieldMetadataItem.type !== FieldMetadataType.PHONES &&
    fieldMetadataItem.type !== FieldMetadataType.EMAILS
  ) {
    return [];
  }

  const categories = (
    fieldMetadataItem.settings as FieldMetadataCategoriesSettings | null
  )?.categories;

  return [...(categories ?? [])].sort(
    (categoryA, categoryB) => categoryA.position - categoryB.position,
  );
};
