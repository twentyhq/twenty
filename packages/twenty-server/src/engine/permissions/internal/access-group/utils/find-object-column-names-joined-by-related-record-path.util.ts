/* @license Enterprise */

import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';

export const findObjectColumnNamesJoinedByRelatedRecordPath = ({
  resolvedRelatedRecordPath: { hops, targetObjectMetadataId },
  objectMetadataId,
}: {
  resolvedRelatedRecordPath: Pick<
    ResolvedRelatedRecordPath,
    'hops' | 'targetObjectMetadataId'
  >;
  objectMetadataId: string;
}): string[] =>
  hops.flatMap(
    (
      {
        flatObjectMetadata: hopSourceFlatObjectMetadata,
        sourceColumnName,
        targetColumnName,
      },
      hopIndex,
    ) => {
      const hopTargetObjectMetadataId =
        hops[hopIndex + 1]?.flatObjectMetadata.id ?? targetObjectMetadataId;

      return [
        ...(hopSourceFlatObjectMetadata.id === objectMetadataId
          ? [sourceColumnName]
          : []),
        ...(hopTargetObjectMetadataId === objectMetadataId
          ? [targetColumnName]
          : []),
      ];
    },
  );
