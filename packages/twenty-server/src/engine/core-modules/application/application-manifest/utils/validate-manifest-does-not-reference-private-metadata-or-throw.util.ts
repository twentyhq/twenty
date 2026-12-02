import { msg } from '@lingui/core/macro';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { FlatEntityMapsExceptionCode } from 'src/engine/metadata-modules/flat-entity/exceptions/flat-entity-maps.exception';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { EMPTY_ORCHESTRATOR_FAILURE_REPORT } from 'src/engine/workspace-manager/workspace-migration/constant/empty-orchestrator-failure-report.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { type HiddenPrivatableUniversalIdentifiers } from 'src/engine/permissions/metadata-permissions/types/hidden-privatable-universal-identifiers.type';
import { findHiddenPrivatableReference } from 'src/engine/permissions/metadata-permissions/utils/find-hidden-privatable-reference.util';
import { getPrivatableReferences } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-references.util';
import { pushToOrchestratorFailureReport } from 'src/engine/workspace-manager/workspace-migration/utils/merge-orchestrator-failure-reports.util';

export const validateManifestDoesNotReferencePrivateMetadataOrThrow = ({
  toAllUniversalFlatEntityMaps,
  hiddenPrivatableUniversalIdentifiers,
}: {
  toAllUniversalFlatEntityMaps: AllFlatEntityMaps;
  hiddenPrivatableUniversalIdentifiers: HiddenPrivatableUniversalIdentifiers;
}): void => {
  const report = EMPTY_ORCHESTRATOR_FAILURE_REPORT();
  let hasFailure = false;

  for (const metadataName of Object.values(ALL_METADATA_NAME)) {
    const privatableReferences = getPrivatableReferences(metadataName).filter(
      (reference) =>
        hiddenPrivatableUniversalIdentifiers[reference.metadataName].size > 0,
    );

    if (privatableReferences.length === 0) {
      continue;
    }

    const flatEntityMaps =
      toAllUniversalFlatEntityMaps[getMetadataFlatEntityMapsKey(metadataName)];

    for (const flatEntity of Object.values(
      flatEntityMaps.byUniversalIdentifier,
    ).filter(isDefined)) {
      const privateReference = findHiddenPrivatableReference({
        flatEntity,
        privatableReferences,
        hiddenPrivatableUniversalIdentifiers,
      });

      if (!isDefined(privateReference)) {
        continue;
      }

      hasFailure = true;
      pushToOrchestratorFailureReport({
        report,
        metadataName,
        items: [
          {
            type: 'create',
            metadataName,
            flatEntityMinimalInformation: {
              universalIdentifier: flatEntity.universalIdentifier,
            },
            errors: [
              {
                code: FlatEntityMapsExceptionCode.ENTITY_NOT_FOUND,
                message: `${privateReference.metadataName} "${privateReference.universalIdentifier}" not found`,
                userFriendlyMessage: msg`Referenced ${privateReference.metadataName} not found`,
                value: privateReference.universalIdentifier,
              },
            ],
          },
        ],
      });
    }
  }

  if (hasFailure) {
    throw new WorkspaceMigrationBuilderException(
      { status: 'fail', report },
      'Manifest references metadata that does not exist',
    );
  }
};
