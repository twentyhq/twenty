import { type AllMetadataName } from 'twenty-shared/metadata';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { fromUniversalOverridesToOverrides } from 'src/engine/metadata-modules/overrides/utils/from-universal-overrides-to-overrides.util';
import { type ViewFilterGroupOverrides } from 'src/engine/metadata-modules/view-filter-group/entities/view-filter-group.entity';
import { type ViewFilterOverrides } from 'src/engine/metadata-modules/view-filter/entities/view-filter.entity';
import { type ViewSortOverrides } from 'src/engine/metadata-modules/view-sort/entities/view-sort.entity';
import { type AllJsonbPropertiesWithSerializedPropertiesForMetadataName } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/constants/all-jsonb-properties-with-serialized-relation-by-metadata-name.constant';
import { fromUniversalOverridesToCommandMenuItemOverrides } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/command-menu-item/services/utils/from-universal-overrides-to-command-menu-item-overrides.util';
import { fromUniversalWidgetAvailabilityToFrontComponentWidgetAvailability } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/front-component/services/utils/from-universal-widget-availability-to-front-component-widget-availability.util';
import { fromUniversalConfigurationToFlatPageLayoutWidgetConfiguration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/page-layout-widget/services/utils/from-universal-configuration-to-flat-page-layout-widget-configuration.util';
import { fromUniversalOverridesToPageLayoutWidgetOverrides } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/page-layout-widget/services/utils/from-universal-overrides-to-page-layout-widget-overrides.util';
import { fromUniversalTriggerSettingsToTriggerSettings } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/trigger/services/utils/from-universal-trigger-settings-to-trigger-settings.util';
import { fromUniversalRelationScopeToViewFieldRelationScope } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/view-field/services/utils/from-universal-relation-scope-to-view-field-relation-scope.util';
import { fromUniversalOverridesToViewFieldOverrides } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/view-field/services/utils/from-universal-overrides-to-view-field-overrides.util';
import { fromUniversalOverridesToViewOverrides } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/action-handlers/view/services/utils/from-universal-overrides-to-view-overrides.util';

type UniversalPropertyTranspilers<TMetadataName extends AllMetadataName> = {
  [
    TProperty in AllJsonbPropertiesWithSerializedPropertiesForMetadataName<TMetadataName> &
      keyof MetadataFlatEntity<TMetadataName> &
      string
  ]: (
    universalValue: NonNullable<
      MetadataUniversalFlatEntity<TMetadataName>[`universal${Capitalize<TProperty>}` &
        keyof MetadataUniversalFlatEntity<TMetadataName>]
    >,
    allFlatEntityMaps: AllFlatEntityMaps,
  ) => MetadataFlatEntity<TMetadataName>[TProperty];
};

export const UNIVERSAL_PROPERTY_TRANSPILERS_BY_METADATA_NAME: {
  [
    TMetadataName in AllMetadataName
  ]?: UniversalPropertyTranspilers<TMetadataName>;
} = {
  commandMenuItem: {
    overrides: (
      universalOverrides,
      { flatObjectMetadataMaps, flatPageLayoutMaps },
    ) =>
      fromUniversalOverridesToCommandMenuItemOverrides({
        universalOverrides,
        flatObjectMetadataMaps,
        flatPageLayoutMaps,
      }),
  },
  frontComponent: {
    widgetAvailability: (
      universalWidgetAvailability,
      { flatObjectMetadataMaps },
    ) =>
      fromUniversalWidgetAvailabilityToFrontComponentWidgetAvailability({
        universalWidgetAvailability,
        flatObjectMetadataMaps,
      }),
  },
  pageLayoutWidget: {
    configuration: (
      universalConfiguration,
      {
        flatFieldMetadataMaps,
        flatFrontComponentMaps,
        flatViewMaps,
        flatViewFieldGroupMaps,
      },
    ) =>
      fromUniversalConfigurationToFlatPageLayoutWidgetConfiguration({
        universalConfiguration,
        flatFieldMetadataMaps,
        flatFrontComponentMaps,
        flatViewMaps,
        flatViewFieldGroupMaps,
      }),
    overrides: (universalOverrides, { flatPageLayoutTabMaps }) =>
      fromUniversalOverridesToPageLayoutWidgetOverrides({
        universalOverrides,
        flatPageLayoutTabMaps,
      }),
  },
  trigger: {
    settings: (
      universalSettings,
      { flatObjectMetadataMaps, flatFieldMetadataMaps },
    ) =>
      fromUniversalTriggerSettingsToTriggerSettings({
        universalSettings,
        flatObjectMetadataMaps,
        flatFieldMetadataMaps,
      }),
  },
  view: {
    overrides: (universalOverrides, { flatFieldMetadataMaps }) =>
      fromUniversalOverridesToViewOverrides({
        universalOverrides,
        flatFieldMetadataMaps,
      }),
  },
  viewField: {
    overrides: (universalOverrides, { flatViewFieldGroupMaps }) =>
      fromUniversalOverridesToViewFieldOverrides({
        universalOverrides,
        flatViewFieldGroupMaps,
      }),
    relationScope: (universalRelationScope, { flatFieldMetadataMaps }) =>
      fromUniversalRelationScopeToViewFieldRelationScope({
        universalRelationScope,
        flatFieldMetadataMaps,
      }),
  },
  viewFilter: {
    overrides: (universalOverrides, allFlatEntityMaps) =>
      fromUniversalOverridesToOverrides<ViewFilterOverrides>({
        metadataName: 'viewFilter',
        universalOverrides,
        allFlatEntityMaps,
      }),
  },
  viewFilterGroup: {
    overrides: (universalOverrides, allFlatEntityMaps) =>
      fromUniversalOverridesToOverrides<ViewFilterGroupOverrides>({
        metadataName: 'viewFilterGroup',
        universalOverrides,
        allFlatEntityMaps,
      }),
  },
  viewSort: {
    overrides: (universalOverrides, allFlatEntityMaps) =>
      fromUniversalOverridesToOverrides<ViewSortOverrides>({
        metadataName: 'viewSort',
        universalOverrides,
        allFlatEntityMaps,
      }),
  },
};
