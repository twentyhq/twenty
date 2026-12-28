import {
  isDefined,
  isQueryTimeFormulaFieldMetadata,
} from 'twenty-shared/utils';

import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

export const findFlatFieldMetadatasSwitchedToComputedOnRead = ({
  fromFlatFieldMetadataMaps,
  flatFieldMetadataMaps,
  orchestratorActionsReport,
}: {
  fromFlatFieldMetadataMaps:
    | Pick<
        MetadataUniversalFlatEntityMaps<'fieldMetadata'>,
        'byUniversalIdentifier'
      >
    | undefined;
  flatFieldMetadataMaps: Pick<
    MetadataUniversalFlatEntityMaps<'fieldMetadata'>,
    'byUniversalIdentifier'
  >;
  orchestratorActionsReport: Pick<OrchestratorActionsReport, 'fieldMetadata'>;
}): UniversalFlatFieldMetadata[] =>
  orchestratorActionsReport.fieldMetadata.update
    .filter(({ update }) => 'formula' in update)
    .map(
      ({ universalIdentifier }) =>
        flatFieldMetadataMaps.byUniversalIdentifier[universalIdentifier],
    )
    .filter(isDefined)
    .filter(
      (flatFieldMetadata) =>
        isQueryTimeFormulaFieldMetadata(flatFieldMetadata) &&
        !isQueryTimeFormulaFieldMetadata(
          fromFlatFieldMetadataMaps?.byUniversalIdentifier[
            flatFieldMetadata.universalIdentifier
          ] ?? {},
        ),
    );
