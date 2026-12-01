import {
  type FieldMetadata,
  type ObjectMetadata,
} from '../../types/ObjectMetadata';

// Same fallback as Twenty when an object has no label identifier: its name field
export const getLabelIdentifierField = (
  objectMetadata: ObjectMetadata,
): FieldMetadata | undefined =>
  objectMetadata.fieldsList.find(
    ({ id }) => id === objectMetadata.labelIdentifierFieldMetadataId,
  ) ?? objectMetadata.fieldsList.find(({ name }) => name === 'name');
