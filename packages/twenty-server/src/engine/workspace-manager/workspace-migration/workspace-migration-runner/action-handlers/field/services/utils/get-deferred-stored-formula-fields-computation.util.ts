import { getFieldMetadataFormulaEvaluation } from 'twenty-shared/utils';

import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type DeferredWorkspaceOperationPayload } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/deferred-workspace-operation.type';

export const getDeferredStoredFormulaFieldsComputation = ({
  flatFieldMetadata,
}: {
  flatFieldMetadata: Pick<FlatFieldMetadata, 'objectMetadataId' | 'formula'>;
}):
  | {
      name: 'compute_storedFormulaFields';
      payload: DeferredWorkspaceOperationPayload<'compute_storedFormulaFields'>;
    }
  | undefined =>
  // Both are written to the column, so the records already there need their value
  ['STORED', 'WRITE_TIME'].includes(
    getFieldMetadataFormulaEvaluation(flatFieldMetadata) ?? '',
  )
    ? {
        name: 'compute_storedFormulaFields' as const,
        payload: { objectMetadataId: flatFieldMetadata.objectMetadataId },
      }
    : undefined;
