/* @license Enterprise */

import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';

export const findRelatedRecordPathColumnNamesOfObject = ({
  resolvedPath: { hops, targetObjectMetadataId },
  objectMetadataId,
}: {
  resolvedPath: Pick<
    ResolvedRelatedRecordPath,
    'hops' | 'targetObjectMetadataId'
  >;
  objectMetadataId: string;
}): string[] =>
  hops.flatMap(
    ({ flatObjectMetadata, sourceColumnName, targetColumnName }, hopIndex) => {
      const followingObjectMetadataId =
        hops[hopIndex + 1]?.flatObjectMetadata.id ?? targetObjectMetadataId;

      return [
        ...(flatObjectMetadata.id === objectMetadataId
          ? [sourceColumnName]
          : []),
        ...(followingObjectMetadataId === objectMetadataId
          ? [targetColumnName]
          : []),
      ];
    },
  );
