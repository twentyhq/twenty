import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { validatePageLayoutFilterBindingTarget } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-target.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { resolveEffectiveUniversalFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity-property.util';
import {
  type OrchestratorActionsReport,
  type OrchestratorFailureReport,
} from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';
import { type UniversalUpdatePageLayoutWidgetAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-widget/types/workspace-migration-page-layout-widget-action.type';

const getEffectiveWidgetTab = (widget: UniversalFlatPageLayoutWidget) =>
  resolveEffectiveUniversalFlatEntityProperty({
    metadataName: 'pageLayoutWidget',
    universalFlatEntity: widget,
    property: 'pageLayoutTabUniversalIdentifier',
  });

const hasWidgetBindingTargetChanged = ({
  update,
  diff,
  flatEntity,
}: Pick<
  UniversalUpdatePageLayoutWidgetAction,
  'update' | 'diff' | 'flatEntity'
>): boolean => {
  if (
    'type' in update ||
    'objectMetadataUniversalIdentifier' in update ||
    'pageLayoutTabUniversalIdentifier' in update
  ) {
    return true;
  }

  return (
    isDefined(flatEntity) &&
    isDefined(diff?.universalOverrides) &&
    getEffectiveWidgetTab({
      ...flatEntity,
      universalOverrides: diff.universalOverrides.before,
    }) !== getEffectiveWidgetTab(flatEntity)
  );
};

export const validatePageLayoutFilterBindingWidgetCrossEntity = ({
  flatEntityMaps,
  updatedWidgets,
}: {
  flatEntityMaps: MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'pageLayoutFilterBinding'>;
  updatedWidgets: OrchestratorActionsReport['pageLayoutWidget']['update'];
}): OrchestratorFailureReport['pageLayoutWidget'] => {
  const changedWidgetIdentifiers = new Set(
    updatedWidgets
      .filter(hasWidgetBindingTargetChanged)
      .map(({ universalIdentifier }) => universalIdentifier),
  );

  if (changedWidgetIdentifiers.size === 0) {
    return [];
  }

  return Object.values(
    flatEntityMaps.flatPageLayoutFilterBindingMaps.byUniversalIdentifier,
  ).flatMap((binding) => {
    if (
      !isDefined(binding) ||
      !changedWidgetIdentifiers.has(
        binding.pageLayoutWidgetUniversalIdentifier,
      ) ||
      isDefined(binding.deletedAt) ||
      !resolveEffectiveFlatEntityProperty({
        metadataName: 'pageLayoutFilterBinding',
        flatEntity: binding,
        property: 'isActive',
      })
    ) {
      return [];
    }

    const error = validatePageLayoutFilterBindingTarget({
      binding,
      flatEntityMaps,
      shouldIgnoreUnavailableTargets: true,
    });

    return isDefined(error)
      ? [
          {
            type: 'update',
            metadataName: 'pageLayoutWidget',
            flatEntityMinimalInformation: {
              universalIdentifier: binding.pageLayoutWidgetUniversalIdentifier,
            },
            errors: [error],
          },
        ]
      : [];
  });
};
