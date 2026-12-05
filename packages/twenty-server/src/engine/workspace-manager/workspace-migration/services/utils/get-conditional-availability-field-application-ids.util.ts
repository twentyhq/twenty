import {
  isDefined,
  listStoredExpressionTreeFieldNodes,
} from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';

export const getConditionalAvailabilityFieldApplicationIds = ({
  allFlatEntityOperationRecordByMetadataName: {
    pageLayoutTab,
    pageLayoutWidget,
  },
  flatFieldMetadataMaps,
}: {
  allFlatEntityOperationRecordByMetadataName: Pick<
    AllFlatEntityOperationRecordByMetadataName,
    'pageLayoutTab' | 'pageLayoutWidget'
  >;
  flatFieldMetadataMaps: AllFlatEntityMaps['flatFieldMetadataMaps'] | undefined;
}): string[] =>
  [
    ...Object.values(pageLayoutTab?.flatEntityToCreate ?? {}),
    ...Object.values(pageLayoutTab?.flatEntityToUpdate ?? {}),
    ...Object.values(pageLayoutWidget?.flatEntityToCreate ?? {}),
    ...Object.values(pageLayoutWidget?.flatEntityToUpdate ?? {}),
  ]
    .flatMap((flatEntity) =>
      listStoredExpressionTreeFieldNodes({
        tree: flatEntity?.conditionalAvailability,
      }),
    )
    .flatMap((fieldNode) => [
      fieldNode.fieldUniversalIdentifier,
      fieldNode.relationFieldUniversalIdentifier,
    ])
    .filter(isDefined)
    .map(
      (fieldUniversalIdentifier) =>
        flatFieldMetadataMaps?.byUniversalIdentifier[fieldUniversalIdentifier]
          ?.applicationId,
    )
    .filter(isDefined);
