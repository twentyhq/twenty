import { compositeTypeDefinitions } from 'twenty-shared/types';

import { ObjectTypeDefinitionKind } from 'src/engine/api/graphql/workspace-schema-builder/enums/object-type-definition-kind.enum';
import { computeCompositeFieldObjectTypeKey } from 'src/engine/api/graphql/workspace-schema-builder/utils/compute-stored-gql-type-key-utils/compute-composite-field-object-type-key.util';
import { computeObjectMetadataObjectTypeKey } from 'src/engine/api/graphql/workspace-schema-builder/utils/compute-stored-gql-type-key-utils/compute-object-metadata-object-type-key.util';

export const isObjectNameSingularCollidingWithCompositeFieldType = (
  nameSingular: string,
): boolean => {
  const objectTypeKey = computeObjectMetadataObjectTypeKey(
    nameSingular,
    ObjectTypeDefinitionKind.Plain,
  );

  return [...compositeTypeDefinitions.keys()].some(
    (compositeFieldMetadataType) =>
      computeCompositeFieldObjectTypeKey(compositeFieldMetadataType) ===
      objectTypeKey,
  );
};
