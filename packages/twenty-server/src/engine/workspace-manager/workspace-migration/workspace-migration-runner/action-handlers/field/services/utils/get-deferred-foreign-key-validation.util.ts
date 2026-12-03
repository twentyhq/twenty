import { RelationType } from 'twenty-shared/types';

import { isMorphOrRelationFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-morph-or-relation-flat-field-metadata.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

export const getDeferredForeignKeyValidation = ({
  flatFieldMetadata,
  shouldDeferActions,
}: {
  flatFieldMetadata: FlatFieldMetadata;
  shouldDeferActions?: boolean;
}):
  | {
      name: 'validate_foreignKey';
      payload: DeferredWorkspaceOperationPayload<'validate_foreignKey'>;
    }
  | undefined => {
  if (!shouldDeferActions) {
    return undefined;
  }

  if (
    !isMorphOrRelationFlatFieldMetadata(flatFieldMetadata) ||
    flatFieldMetadata.settings?.relationType !== RelationType.MANY_TO_ONE
  ) {
    return undefined;
  }

  return {
    name: 'validate_foreignKey' as const,
    payload: { fieldMetadataId: flatFieldMetadata.id },
  };
};
