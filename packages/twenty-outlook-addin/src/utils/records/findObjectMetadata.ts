import { type ObjectMetadata } from '../../types/ObjectMetadata';

export const findObjectMetadata = ({
  objectMetadataItems,
  objectName,
}: {
  objectMetadataItems: ObjectMetadata[];
  objectName: string;
}): ObjectMetadata | undefined =>
  objectMetadataItems.find(({ nameSingular }) => nameSingular === objectName);
