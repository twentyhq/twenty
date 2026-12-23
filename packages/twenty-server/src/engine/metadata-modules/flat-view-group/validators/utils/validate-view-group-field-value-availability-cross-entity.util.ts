import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { ViewExceptionCode } from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { type OrchestratorFailureReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type UniversalFlatViewGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-group.type';
import { getEmptyFlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/utils/get-flat-entity-validation-error.util';

type ViewGroupMaps = {
  byUniversalIdentifier: Partial<
    Record<
      string,
      Pick<
        UniversalFlatViewGroup,
        | 'universalIdentifier'
        | 'viewUniversalIdentifier'
        | 'fieldValue'
        | 'isActive'
        | 'overrides'
        | 'applicationUniversalIdentifier'
      >
    >
  >;
};

type ViewGroupActions = {
  create: { flatEntities: { universalIdentifier: string }[] }[];
  update: { universalIdentifier: string; update: object }[];
  delete: { universalIdentifier: string }[];
};

// Final state, so one migration can swap values; workspace-wide, as an app build does not hold the groups the workspace added to its views.
// Inactive groups are skipped: a regrouped view keeps the application's groups for its former field.
export const validateViewGroupFieldValueAvailabilityCrossEntity = ({
  workspaceFlatViewGroupMaps,
  optimisticUniversalFlatMaps: { flatViewGroupMaps },
  orchestratorActionsReport,
}: {
  workspaceFlatViewGroupMaps?: ViewGroupMaps;
  optimisticUniversalFlatMaps: { flatViewGroupMaps: ViewGroupMaps };
  orchestratorActionsReport: { viewGroup: ViewGroupActions };
}): Pick<OrchestratorFailureReport, 'viewGroup'> => {
  const validationErrors: Pick<OrchestratorFailureReport, 'viewGroup'> = {
    viewGroup: [],
  };
  const isInactiveInWorkspace = (universalIdentifier: string) => {
    const workspaceFlatViewGroup =
      workspaceFlatViewGroupMaps?.byUniversalIdentifier[universalIdentifier];

    return (
      isDefined(workspaceFlatViewGroup) &&
      !isFlatEntityActive({
        metadataName: 'viewGroup',
        flatEntity: workspaceFlatViewGroup,
      })
    );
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
        ({ universalIdentifier, update }) =>
          'fieldValue' in update ||
          'viewUniversalIdentifier' in update ||
          isInactiveInWorkspace(universalIdentifier),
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
      (flatViewGroup) =>
        !deletedUniversalIdentifiers.has(flatViewGroup.universalIdentifier) &&
        isFlatEntityActive({
          metadataName: 'viewGroup',
          flatEntity: flatViewGroup,
        }),
    );

  for (const { universalIdentifier, type } of viewGroupsToValidate) {
    const flatViewGroup =
      flatViewGroupMaps.byUniversalIdentifier[universalIdentifier];

    if (
      !isDefined(flatViewGroup) ||
      !isFlatEntityActive({
        metadataName: 'viewGroup',
        flatEntity: flatViewGroup,
      })
    ) {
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
