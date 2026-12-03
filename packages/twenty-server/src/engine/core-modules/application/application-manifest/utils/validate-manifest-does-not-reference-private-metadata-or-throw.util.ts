import { msg } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { findPrivateParentUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/find-private-parent-universal-identifier.util';
import { getPrivatableParentRelations } from 'src/engine/core-modules/application/application-manifest/utils/get-privatable-parent-relations.util';
import { FlatEntityMapsExceptionCode } from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { EMPTY_ORCHESTRATOR_FAILURE_REPORT } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-failure-report.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { pushToOrchestratorFailureReport } from 'src/engine/workspace-manager/workspace-migration/utils/merge-orchestrator-failure-reports.util';

export const validateManifestDoesNotReferencePrivateMetadataOrThrow = ({
  allFlatEntityOperationRecordByMetadataName,
  privateUniversalIdentifiersByMetadataName,
}: {
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  privateUniversalIdentifiersByMetadataName: PrivateUniversalIdentifiersByMetadataName;
}): void => {
  const report = EMPTY_ORCHESTRATOR_FAILURE_REPORT();

  for (const metadataName of Object.values(ALL_METADATA_NAME)) {
    const operations = allFlatEntityOperationRecordByMetadataName[metadataName];

    if (!isDefined(operations)) {
      continue;
    }

    const privatableParentRelations = getPrivatableParentRelations({
      metadataName,
      privateUniversalIdentifiersByMetadataName,
    });

    if (privatableParentRelations.length === 0) {
      continue;
    }

    for (const [type, entities] of [
      ['create', operations.flatEntityToCreate],
      ['update', operations.flatEntityToUpdate],
    ] as const) {
      for (const flatEntity of Object.values(entities).filter(isDefined)) {
        const privateParent = findPrivateParentUniversalIdentifier({
          flatEntity,
          privatableParentRelations,
          privateUniversalIdentifiersByMetadataName,
        });

        if (!isDefined(privateParent)) {
          continue;
        }

        pushToOrchestratorFailureReport({
          report,
          metadataName,
          items: [
            {
              type,
              metadataName,
              flatEntityMinimalInformation: {
                universalIdentifier: flatEntity.universalIdentifier,
              },
              errors: [
                {
                  code: FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
                  message: `${privateParent.metadataName} "${privateParent.universalIdentifier}" not found`,
                  userFriendlyMessage: msg`Referenced ${privateParent.metadataName} not found`,
                  value: privateParent.universalIdentifier,
                },
              ],
            },
          ],
        });
      }
    }
  }

  if (Object.values(report).some((failures) => failures.length > 0)) {
    throw new WorkspaceMigrationBuilderException(
      { status: 'fail', report },
      'Manifest references metadata that does not exist',
    );
  }
};
