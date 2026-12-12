import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';

export const useObjectMetadataItemsThatCanHavePermission = () => {
  const { activeObjectMetadataItems: objectMetadataItems } =
    useFilteredObjectMetadataItems();

  const objectMetadataItemsThatCanHavePermission = objectMetadataItems.filter(
    (objectMetadataItem) => objectMetadataItem.isUIEditable,
  );

  const regularObjectMetadataItems =
    objectMetadataItemsThatCanHavePermission.filter(
      (objectMetadataItem) => !objectMetadataItem.isSystem,
    );

  const advancedObjectMetadataItems =
    objectMetadataItemsThatCanHavePermission.filter(
      (objectMetadataItem) => objectMetadataItem.isSystem,
    );

  return {
    objectMetadataItemsThatCanHavePermission,
    regularObjectMetadataItems,
    advancedObjectMetadataItems,
  };
};
