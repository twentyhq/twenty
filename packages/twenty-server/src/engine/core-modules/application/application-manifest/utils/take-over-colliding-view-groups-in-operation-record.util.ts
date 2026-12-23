import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatViewGroupMaps } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group-maps.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { dispatchUpdateToAuthoredOverride } from 'src/engine/metadata-modules/overrides/utils/dispatch-update-to-authored-override.util';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import { readAuthoredOverrideEntry } from 'src/engine/metadata-modules/overrides/utils/read-authored-override-entry.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { type ViewGroupOverrides } from 'src/engine/metadata-modules/view-group/entities/view-group.entity';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';
import { type UniversalFlatViewGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-group.type';

type ViewGroupCustomization = Pick<
  ViewGroupOverrides,
  'isVisible' | 'position'
>;

const getViewGroupKey = ({
  viewUniversalIdentifier,
  fieldValue,
}: Pick<UniversalFlatViewGroup, 'viewUniversalIdentifier' | 'fieldValue'>) =>
  JSON.stringify([viewUniversalIdentifier, fieldValue]);

const pickViewGroupCustomization = ({
  isVisible,
  position,
}: ViewGroupCustomization): ViewGroupCustomization => ({
  ...(isDefined(isVisible) ? { isVisible } : {}),
  ...(isDefined(position) ? { position } : {}),
});

const getWorkspaceCustomization = ({
  flatViewGroup,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  flatViewGroup: Pick<
    FlatViewGroup,
    'overrides' | 'applicationUniversalIdentifier' | 'isVisible' | 'position'
  >;
  workspaceCustomApplicationUniversalIdentifier: string;
}): ViewGroupCustomization => {
  const workspaceOverride = pickViewGroupCustomization(
    readAuthoredOverrideEntry<ViewGroupOverrides>({
      metadataName: 'viewGroup',
      overrides: flatViewGroup.overrides,
      authorUniversalIdentifier: workspaceCustomApplicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
    }) ?? {},
  );

  if (
    flatViewGroup.applicationUniversalIdentifier !==
    workspaceCustomApplicationUniversalIdentifier
  ) {
    return workspaceOverride;
  }

  return {
    isVisible: flatViewGroup.isVisible,
    position: flatViewGroup.position,
    ...workspaceOverride,
  };
};

// Groups follow the view's grouped field, so the application declaring the view takes over the other groups for its values
export const takeOverCollidingViewGroupsInOperationRecord = ({
  allFlatEntityOperationRecordByMetadataName,
  existingFlatViewGroupMaps,
  existingFlatViewMaps,
  existingFlatFieldMetadataMaps,
  toFlatViewGroupMaps,
  toFlatViewMaps,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  existingFlatViewGroupMaps: Pick<FlatViewGroupMaps, 'byUniversalIdentifier'>;
  existingFlatViewMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<
          FlatView,
          | 'mainGroupByFieldMetadataId'
          | 'overrides'
          | 'applicationUniversalIdentifier'
        >
      >
    >;
  };
  existingFlatFieldMetadataMaps: Pick<
    FlatEntityMaps<FlatFieldMetadata>,
    'universalIdentifierById'
  >;
  toFlatViewGroupMaps: Pick<
    MetadataUniversalFlatEntityMaps<'viewGroup'>,
    'byUniversalIdentifier'
  >;
  toFlatViewMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<UniversalFlatView, 'mainGroupByFieldMetadataUniversalIdentifier'>
      >
    >;
  };
  workspaceCustomApplicationUniversalIdentifier: string;
}): AllFlatEntityOperationRecordByMetadataName => {
  const isGroupedByDeclaredField = (viewUniversalIdentifier: string) => {
    const toFlatView =
      toFlatViewMaps.byUniversalIdentifier[viewUniversalIdentifier];
    const existingFlatView =
      existingFlatViewMaps.byUniversalIdentifier[viewUniversalIdentifier];

    if (!isDefined(toFlatView) || !isDefined(existingFlatView)) {
      return isDefined(toFlatView);
    }

    const effectiveMainGroupByFieldMetadataId =
      resolveEffectiveFlatEntityProperty({
        metadataName: 'view',
        flatEntity: existingFlatView,
        property: 'mainGroupByFieldMetadataId',
      });

    if (
      effectiveMainGroupByFieldMetadataId ===
      existingFlatView.mainGroupByFieldMetadataId
    ) {
      return true;
    }

    return (
      (isDefined(effectiveMainGroupByFieldMetadataId)
        ? existingFlatFieldMetadataMaps.universalIdentifierById[
            effectiveMainGroupByFieldMetadataId
          ]
        : null) === toFlatView.mainGroupByFieldMetadataUniversalIdentifier
    );
  };

  const declaredFlatViewGroupByKey = new Map(
    Object.values(toFlatViewGroupMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (flatViewGroup) =>
          isGroupedByDeclaredField(flatViewGroup.viewUniversalIdentifier) &&
          isFlatEntityActive({
            metadataName: 'viewGroup',
            flatEntity:
              existingFlatViewGroupMaps.byUniversalIdentifier[
                flatViewGroup.universalIdentifier
              ] ?? flatViewGroup,
          }),
      )
      .map((flatViewGroup) => [getViewGroupKey(flatViewGroup), flatViewGroup]),
  );

  const collidingFlatViewGroups = Object.values(
    existingFlatViewGroupMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      (flatViewGroup) =>
        !isDefined(
          toFlatViewGroupMaps.byUniversalIdentifier[
            flatViewGroup.universalIdentifier
          ],
        ) &&
        declaredFlatViewGroupByKey.has(getViewGroupKey(flatViewGroup)) &&
        isFlatEntityActive({
          metadataName: 'viewGroup',
          flatEntity: flatViewGroup,
        }),
    );

  if (collidingFlatViewGroups.length === 0) {
    return allFlatEntityOperationRecordByMetadataName;
  }

  const viewGroupOperationRecord =
    allFlatEntityOperationRecordByMetadataName.viewGroup;
  const flatEntityToCreate = {
    ...viewGroupOperationRecord?.flatEntityToCreate,
  };
  const flatEntityToUpdate = {
    ...viewGroupOperationRecord?.flatEntityToUpdate,
  };

  for (const collidingFlatViewGroup of collidingFlatViewGroups) {
    const declaredFlatViewGroup = declaredFlatViewGroupByKey.get(
      getViewGroupKey(collidingFlatViewGroup),
    );

    if (
      !isDefined(declaredFlatViewGroup) ||
      declaredFlatViewGroup.applicationUniversalIdentifier ===
        workspaceCustomApplicationUniversalIdentifier
    ) {
      continue;
    }

    const { universalIdentifier } = declaredFlatViewGroup;
    const operationRecordToMutate = isDefined(
      flatEntityToCreate[universalIdentifier],
    )
      ? flatEntityToCreate
      : flatEntityToUpdate;
    const targetFlatViewGroup = operationRecordToMutate[
      universalIdentifier
    ] ?? {
      ...declaredFlatViewGroup,
      overrides:
        existingFlatViewGroupMaps.byUniversalIdentifier[universalIdentifier]
          ?.overrides ?? declaredFlatViewGroup.overrides,
    };

    const existingWorkspaceOverride =
      readAuthoredOverrideEntry<ViewGroupOverrides>({
        metadataName: 'viewGroup',
        overrides: targetFlatViewGroup.overrides,
        authorUniversalIdentifier:
          workspaceCustomApplicationUniversalIdentifier,
        workspaceCustomApplicationUniversalIdentifier,
      }) ?? {};
    const customizationToCarry = Object.fromEntries(
      Object.entries(
        getWorkspaceCustomization({
          flatViewGroup: collidingFlatViewGroup,
          workspaceCustomApplicationUniversalIdentifier,
        }),
      ).filter(([property]) => !(property in existingWorkspaceOverride)),
    );

    const { overrides } = dispatchUpdateToAuthoredOverride<
      ViewGroupCustomization,
      ViewGroupOverrides
    >({
      metadataName: 'viewGroup',
      updatedProperties: customizationToCarry,
      existingEntity: targetFlatViewGroup,
      existingOverrides: targetFlatViewGroup.overrides,
      authorUniversalIdentifier: workspaceCustomApplicationUniversalIdentifier,
      authorContext: {
        workspaceCustomApplicationUniversalIdentifier,
        ownerApplicationUniversalIdentifier:
          targetFlatViewGroup.applicationUniversalIdentifier,
      },
    });

    operationRecordToMutate[universalIdentifier] = {
      ...targetFlatViewGroup,
      overrides,
    };
  }

  return {
    ...allFlatEntityOperationRecordByMetadataName,
    viewGroup: {
      flatEntityToCreate,
      flatEntityToUpdate,
      flatEntityToDelete: {
        ...viewGroupOperationRecord?.flatEntityToDelete,
        ...Object.fromEntries(
          collidingFlatViewGroups.map((flatViewGroup) => [
            flatViewGroup.universalIdentifier,
            flatViewGroup,
          ]),
        ),
      },
    },
  };
};
