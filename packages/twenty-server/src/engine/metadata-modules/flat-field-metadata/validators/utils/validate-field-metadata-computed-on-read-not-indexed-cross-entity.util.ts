import { msg, t } from '@lingui/core/macro';
import {
  isDefined,
  isQueryTimeFormulaFieldMetadata,
} from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import {
  type OrchestratorActionsReport,
  type OrchestratorFailureReport,
} from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';

// Reads go through the on-read expression, so the column and its index would go stale and unused.
// Checked on the final state so a migration can delete the index and switch the formula together.
export const validateFieldMetadataComputedOnReadNotIndexedCrossEntity = ({
  fromFlatFieldMetadataMaps,
  optimisticUniversalFlatMaps: { flatFieldMetadataMaps, flatIndexMaps },
  orchestratorActionsReport,
}: {
  fromFlatFieldMetadataMaps:
    | MetadataUniversalFlatEntityMaps<'fieldMetadata'>
    | undefined;
  optimisticUniversalFlatMaps: Pick<
    AllUniversalFlatEntityMaps,
    'flatFieldMetadataMaps' | 'flatIndexMaps'
  >;
  orchestratorActionsReport: Pick<OrchestratorActionsReport, 'fieldMetadata'>;
}): Pick<OrchestratorFailureReport, 'fieldMetadata'> => {
  const validationErrors: Pick<OrchestratorFailureReport, 'fieldMetadata'> = {
    fieldMetadata: [],
  };

  const fieldsSwitchedToComputedOnRead =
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

  if (fieldsSwitchedToComputedOnRead.length === 0) {
    return validationErrors;
  }

  const flatIndexes = Object.values(flatIndexMaps.byUniversalIdentifier).filter(
    isDefined,
  );

  for (const flatFieldMetadata of fieldsSwitchedToComputedOnRead) {
    const indexNames = flatIndexes
      .filter(({ universalFlatIndexFieldMetadatas }) =>
        universalFlatIndexFieldMetadatas.some(
          ({ fieldMetadataUniversalIdentifier }) =>
            fieldMetadataUniversalIdentifier ===
            flatFieldMetadata.universalIdentifier,
        ),
      )
      .map(({ name }) => name);

    if (indexNames.length === 0) {
      continue;
    }

    const fieldName = flatFieldMetadata.name;
    const indexNamesText = indexNames.join(', ');

    const failedValidation = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier: flatFieldMetadata.universalIdentifier,
        name: fieldName,
        objectMetadataUniversalIdentifier:
          flatFieldMetadata.objectMetadataUniversalIdentifier,
      },
      metadataName: 'fieldMetadata',
      type: 'update',
    });

    failedValidation.errors.push({
      code: FieldMetadataExceptionCode.FIELD_MUTATION_NOT_ALLOWED,
      message: t`Formula field ${fieldName} cannot be computed on read while indexed by: ${indexNamesText}`,
      userFriendlyMessage: msg`Delete the indexes on this formula before computing it on read`,
    });

    validationErrors.fieldMetadata.push(failedValidation);
  }

  return validationErrors;
};
