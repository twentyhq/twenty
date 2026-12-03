import { isDefined } from 'twenty-shared/utils';

import { type MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity-and-related-flat-entity-maps-for-validation.type';
import { validatePageLayoutFilterBindingTarget } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-target.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { resolveEffectiveUniversalFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-universal-flat-entity.util';
import { type OrchestratorActionsReport } from 'src/engine/workspace-manager/workspace-migration/types/workspace-migration-orchestrator.type';
import { type UniversalFlatPageLayoutFilterBinding } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter-binding.type';
import { type UniversalUpdatePageLayoutWidgetAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-widget/types/workspace-migration-page-layout-widget-action.type';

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
    'pageLayoutTabUniversalIdentifier' in update ||
    'isActive' in update
  ) {
    return true;
  }

  if (!isDefined(flatEntity) || !isDefined(diff?.universalOverrides)) {
    return false;
  }

  const previousWidget = resolveEffectiveUniversalFlatEntity({
    metadataName: 'pageLayoutWidget',
    universalFlatEntity: {
      ...flatEntity,
      universalOverrides: diff.universalOverrides.before,
    },
  });
  const nextWidget = resolveEffectiveUniversalFlatEntity({
    metadataName: 'pageLayoutWidget',
    universalFlatEntity: flatEntity,
  });

  return (
    previousWidget.isActive !== nextWidget.isActive ||
    previousWidget.pageLayoutTabUniversalIdentifier !==
      nextWidget.pageLayoutTabUniversalIdentifier
  );
};

export const getIncompatiblePageLayoutFilterBindingsForUpdatedWidgets = ({
  flatEntityMaps,
  updatedWidgets,
}: {
  flatEntityMaps: MetadataUniversalFlatEntityAndRelatedFlatEntityMapsForValidation<'pageLayoutFilterBinding'>;
  updatedWidgets: OrchestratorActionsReport['pageLayoutWidget']['update'];
}): UniversalFlatPageLayoutFilterBinding[] => {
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
  ).filter((binding): binding is UniversalFlatPageLayoutFilterBinding => {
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
      return false;
    }

    return isDefined(
      validatePageLayoutFilterBindingTarget({
        binding,
        flatEntityMaps,
        shouldIgnoreUnavailableTargets: true,
      }),
    );
  });
};
