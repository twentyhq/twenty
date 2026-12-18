import {
  STANDARD_OBJECTS,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-shared/metadata';
import { v7 } from 'uuid';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { findFlatEntityByUniversalIdentifierOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier-or-throw.util';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type StandardObjectMetadataRelatedEntityIds } from 'src/engine/workspace-manager/twenty-standard-application/utils/get-standard-object-metadata-related-entity-ids.util';
import { type StandardPageLayoutMetadataRelatedEntityIds } from 'src/engine/workspace-manager/twenty-standard-application/utils/get-standard-page-layout-metadata-related-entity-ids.util';

const OWNER_FILTER_WIDGET_NAMES = [
  'dealsByCompany',
  'pipelineValueByStage',
  'revenueTimeline',
  'opportunitiesByOwner',
  'dealsCreatedThisMonth',
  'dealValueCreatedThisMonth',
] as const;

export const buildStandardFlatPageLayoutFilterBindingMetadataMaps = ({
  now,
  workspaceId,
  twentyStandardApplicationId,
  standardObjectMetadataRelatedEntityIds,
  standardPageLayoutMetadataRelatedEntityIds,
  dependencyFlatEntityMaps: { flatPageLayoutFilterMaps },
}: {
  now: string;
  workspaceId: string;
  twentyStandardApplicationId: string;
  standardObjectMetadataRelatedEntityIds: StandardObjectMetadataRelatedEntityIds;
  standardPageLayoutMetadataRelatedEntityIds: StandardPageLayoutMetadataRelatedEntityIds;
  dependencyFlatEntityMaps: {
    flatPageLayoutFilterMaps: FlatEntityMaps<FlatPageLayoutFilter>;
  };
}): FlatEntityMaps<FlatPageLayoutFilterBinding> => {
  const myFirstDashboard =
    STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.myFirstDashboard;
  const ownerFilterDefinition = myFirstDashboard.filters.owner;
  const ownerFilter = findFlatEntityByUniversalIdentifierOrThrow({
    flatEntityMaps: flatPageLayoutFilterMaps,
    universalIdentifier: ownerFilterDefinition.universalIdentifier,
  });
  const widgetIds =
    standardPageLayoutMetadataRelatedEntityIds.myFirstDashboard.tabs.tab1
      .widgets;
  const widgetDefinitions = myFirstDashboard.tabs.tab1.widgets;

  let flatPageLayoutFilterBindingMaps = createEmptyFlatEntityMaps();

  for (const widgetName of OWNER_FILTER_WIDGET_NAMES) {
    flatPageLayoutFilterBindingMaps = addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: {
        id: v7(),
        universalIdentifier:
          ownerFilterDefinition.bindings[widgetName].universalIdentifier,
        applicationId: twentyStandardApplicationId,
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION.universalIdentifier,
        workspaceId,
        pageLayoutFilterId: ownerFilter.id,
        pageLayoutFilterUniversalIdentifier: ownerFilter.universalIdentifier,
        pageLayoutWidgetId: widgetIds[widgetName].id,
        pageLayoutWidgetUniversalIdentifier:
          widgetDefinitions[widgetName].universalIdentifier,
        fieldMetadataId:
          standardObjectMetadataRelatedEntityIds.opportunity.fields.owner.id,
        fieldMetadataUniversalIdentifier:
          STANDARD_OBJECTS.opportunity.fields.owner.universalIdentifier,
        relationTargetFieldMetadataId: null,
        relationTargetFieldMetadataUniversalIdentifier: null,
        subFieldName: null,
        isActive: true,
        overrides: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      },
      flatEntityMaps: flatPageLayoutFilterBindingMaps,
    });
  }

  return flatPageLayoutFilterBindingMaps;
};
