import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { validatePageLayoutFilterBindingTarget } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-target.util';
import { resolveFlatEntityAfterStateForSideEffect } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/resolve-flat-entity-after-state-for-side-effect.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { type AllUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/all-universal-flat-entity-maps.type';
import { type UniversalFlatPageLayoutFilterBinding } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter-binding.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';

const BINDING_TARGET_WIDGET_PROPERTIES = [
  'type',
  'objectMetadataUniversalIdentifier',
  'pageLayoutTabUniversalIdentifier',
  'isActive',
] as const satisfies (keyof UniversalFlatPageLayoutWidget)[];

export const getIncompatiblePageLayoutFilterBindingsForUpdatedWidget = ({
  updatedWidget,
  allFlatEntityOperationRecordByMetadataName,
  relatedFlatEntityMaps,
}: {
  updatedWidget: UniversalFlatPageLayoutWidget;
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
  relatedFlatEntityMaps: Pick<
    AllUniversalFlatEntityMaps,
    | 'flatPageLayoutWidgetMaps'
    | 'flatPageLayoutTabMaps'
    | 'flatPageLayoutFilterMaps'
    | 'flatPageLayoutFilterBindingMaps'
    | 'flatFieldMetadataMaps'
  >;
}): UniversalFlatPageLayoutFilterBinding[] => {
  const existingWidget =
    relatedFlatEntityMaps.flatPageLayoutWidgetMaps.byUniversalIdentifier[
      updatedWidget.universalIdentifier
    ];

  if (!isDefined(existingWidget)) {
    return [];
  }

  const effectiveExistingWidget = resolveEffectiveUniversalFlatEntity({
    metadataName: 'pageLayoutWidget',
    universalFlatEntity: existingWidget,
  });
  const effectiveUpdatedWidget = resolveEffectiveUniversalFlatEntity({
    metadataName: 'pageLayoutWidget',
    universalFlatEntity: updatedWidget,
  });

  if (
    BINDING_TARGET_WIDGET_PROPERTIES.every(
      (property) =>
        effectiveExistingWidget[property] === effectiveUpdatedWidget[property],
    )
  ) {
    return [];
  }

  const {
    pageLayoutFilterBinding: bindingOperations,
    pageLayoutFilter: filterOperations,
    pageLayoutTab: tabOperations,
    fieldMetadata: fieldOperations,
  } = allFlatEntityOperationRecordByMetadataName;
  const tabUniversalIdentifier =
    effectiveUpdatedWidget.pageLayoutTabUniversalIdentifier;
  const flatPageLayoutWidgetMaps = {
    byUniversalIdentifier: {
      [updatedWidget.universalIdentifier]: updatedWidget,
    },
  };
  const flatPageLayoutTabMaps = {
    byUniversalIdentifier: {
      [tabUniversalIdentifier]: resolveFlatEntityAfterStateForSideEffect({
        universalIdentifier: tabUniversalIdentifier,
        flatEntityOperations: tabOperations,
        existingFlatEntity:
          relatedFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier[
            tabUniversalIdentifier
          ],
      }),
    },
  };
  const resolveFieldAfterState = (universalIdentifier: string) =>
    resolveFlatEntityAfterStateForSideEffect({
      universalIdentifier,
      flatEntityOperations: fieldOperations,
      existingFlatEntity:
        relatedFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
          universalIdentifier
        ],
    });

  return Object.values(
    relatedFlatEntityMaps.flatPageLayoutFilterBindingMaps.byUniversalIdentifier,
  ).filter((binding): binding is NonNullable<typeof binding> => {
    if (
      !isDefined(binding) ||
      binding.pageLayoutWidgetUniversalIdentifier !==
        updatedWidget.universalIdentifier ||
      isDefined(binding.deletedAt) ||
      !resolveEffectiveFlatEntityProperty({
        metadataName: 'pageLayoutFilterBinding',
        flatEntity: binding,
        property: 'isActive',
      }) ||
      // The builder validates a binding the caller changes in the same migration.
      isDefined(
        bindingOperations?.flatEntityToUpdate[binding.universalIdentifier],
      ) ||
      isDefined(
        bindingOperations?.flatEntityToDelete[binding.universalIdentifier],
      )
    ) {
      return false;
    }

    const {
      pageLayoutFilterUniversalIdentifier: filterUniversalIdentifier,
      fieldMetadataUniversalIdentifier: fieldUniversalIdentifier,
      relationTargetFieldMetadataUniversalIdentifier:
        relationTargetFieldUniversalIdentifier,
    } = binding;

    return isDefined(
      validatePageLayoutFilterBindingTarget({
        binding,
        shouldIgnoreUnavailableTargets: true,
        flatEntityMaps: {
          flatPageLayoutWidgetMaps,
          flatPageLayoutTabMaps,
          flatPageLayoutFilterMaps: {
            byUniversalIdentifier: {
              [filterUniversalIdentifier]:
                resolveFlatEntityAfterStateForSideEffect({
                  universalIdentifier: filterUniversalIdentifier,
                  flatEntityOperations: filterOperations,
                  existingFlatEntity:
                    relatedFlatEntityMaps.flatPageLayoutFilterMaps
                      .byUniversalIdentifier[filterUniversalIdentifier],
                }),
            },
          },
          flatFieldMetadataMaps: {
            byUniversalIdentifier: {
              [fieldUniversalIdentifier]: resolveFieldAfterState(
                fieldUniversalIdentifier,
              ),
              ...(isDefined(relationTargetFieldUniversalIdentifier)
                ? {
                    [relationTargetFieldUniversalIdentifier]:
                      resolveFieldAfterState(
                        relationTargetFieldUniversalIdentifier,
                      ),
                  }
                : {}),
            },
          },
        },
      }),
    );
  });
};
