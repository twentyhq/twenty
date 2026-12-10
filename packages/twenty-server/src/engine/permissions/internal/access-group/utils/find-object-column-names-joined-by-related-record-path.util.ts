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
  hops.flatMap((hop, hopIndex) => {
    const nextHop = hops[hopIndex + 1];
    const hopSourceObjectMetadataId = hop.flatObjectMetadata.id;
    const hopTargetObjectMetadataId =
      nextHop?.flatObjectMetadata.id ?? targetObjectMetadataId;
    const objectColumnNamesJoinedAsHopSource =
      hopSourceObjectMetadataId === objectMetadataId
        ? [hop.sourceColumnName]
        : [];
    const objectColumnNamesJoinedAsHopTarget =
      hopTargetObjectMetadataId === objectMetadataId
        ? [hop.targetColumnName]
        : [];

    return [
      ...objectColumnNamesJoinedAsHopSource,
      ...objectColumnNamesJoinedAsHopTarget,
    ];
  });
