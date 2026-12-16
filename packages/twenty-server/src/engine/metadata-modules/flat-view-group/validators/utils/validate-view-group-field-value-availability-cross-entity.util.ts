import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { ViewExceptionCode } from 'src/engine/metadata-modules/view/exceptions/view.exception';
import {
  type OrchestratorActionsReport,
  type OrchestratorFailureReport,
} from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';

// Final state, so one migration can swap values; workspace-wide, as an app build does not hold the groups the workspace added to its views
export const validateViewGroupFieldValueAvailabilityCrossEntity = ({
  workspaceFlatViewGroupMaps,
  optimisticUniversalFlatMaps: { flatViewGroupMaps },
  orchestratorActionsReport,
}: {
  workspaceFlatViewGroupMaps?: Pick<
    MetadataUniversalFlatEntityMaps<'viewGroup'>,
    'byUniversalIdentifier'
  >;
  optimisticUniversalFlatMaps: Pick<
    AllUniversalFlatEntityMaps,
    'flatViewGroupMaps'
  >;
  orchestratorActionsReport: Pick<OrchestratorActionsReport, 'viewGroup'>;
}): Pick<OrchestratorFailureReport, 'viewGroup'> => {
  const validationErrors: Pick<OrchestratorFailureReport, 'viewGroup'> = {
    viewGroup: [],
  };

  const viewGroupsToValidate = [
    ...orchestratorActionsReport.viewGroup.create.flatMap(({ flatEntities }) =>
      flatEntities.map(({ universalIdentifier }) => ({
        universalIdentifier,
        type: 'create' as const,
      })),
    ),
    ...orchestratorActionsReport.viewGroup.update
      .filter(
        ({ update }) =>
          'fieldValue' in update || 'viewUniversalIdentifier' in update,
      )
      .map(({ universalIdentifier }) => ({
        universalIdentifier,
        type: 'update' as const,
      })),
  ];

  if (viewGroupsToValidate.length === 0) {
    return validationErrors;
  }

  const deletedUniversalIdentifiers = new Set(
    orchestratorActionsReport.viewGroup.delete.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
  );
  const finalFlatViewGroups = Object.values({
    ...workspaceFlatViewGroupMaps?.byUniversalIdentifier,
    ...flatViewGroupMaps.byUniversalIdentifier,
  })
    .filter(isDefined)
    .filter(
      ({ universalIdentifier }) =>
        !deletedUniversalIdentifiers.has(universalIdentifier),
    );

  for (const { universalIdentifier, type } of viewGroupsToValidate) {
    const flatViewGroup =
      flatViewGroupMaps.byUniversalIdentifier[universalIdentifier];

    if (!isDefined(flatViewGroup)) {
      continue;
    }

    const { fieldValue, viewUniversalIdentifier } = flatViewGroup;
    const conflictingUniversalIdentifier = finalFlatViewGroups.find(
      (otherFlatViewGroup) =>
        otherFlatViewGroup.universalIdentifier !== universalIdentifier &&
        otherFlatViewGroup.viewUniversalIdentifier ===
          viewUniversalIdentifier &&
        otherFlatViewGroup.fieldValue === fieldValue,
    )?.universalIdentifier;

    if (!isDefined(conflictingUniversalIdentifier)) {
      continue;
    }

    const failedValidation = getEmptyFlatEntityValidationError({
      flatEntityMinimalInformation: {
        universalIdentifier,
        viewUniversalIdentifier,
      },
      metadataName: 'viewGroup',
      type,
    });

    failedValidation.errors.push({
      code: ViewExceptionCode.INVALID_VIEW_DATA,
      message: t`Field value "${fieldValue}" is not available as it is already used by view group ${conflictingUniversalIdentifier} of view ${viewUniversalIdentifier}`,
      userFriendlyMessage: msg`This view already has a group for this value`,
      value: fieldValue,
    });

    validationErrors.viewGroup.push(failedValidation);
  }

  return validationErrors;
};
