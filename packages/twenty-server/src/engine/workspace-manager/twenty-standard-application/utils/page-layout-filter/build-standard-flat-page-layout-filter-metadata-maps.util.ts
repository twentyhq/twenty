import {
  STANDARD_OBJECTS,
  STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-shared/metadata';
import { v7 } from 'uuid';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { type StandardObjectMetadataRelatedEntityIds } from 'src/engine/workspace-manager/twenty-standard-application/utils/get-standard-object-metadata-related-entity-ids.util';
import { type StandardPageLayoutMetadataRelatedEntityIds } from 'src/engine/workspace-manager/twenty-standard-application/utils/get-standard-page-layout-metadata-related-entity-ids.util';

export const buildStandardFlatPageLayoutFilterMetadataMaps = ({
  now,
  workspaceId,
  twentyStandardApplicationId,
  standardObjectMetadataRelatedEntityIds,
  standardPageLayoutMetadataRelatedEntityIds,
}: {
  now: string;
  workspaceId: string;
  twentyStandardApplicationId: string;
  standardObjectMetadataRelatedEntityIds: StandardObjectMetadataRelatedEntityIds;
  standardPageLayoutMetadataRelatedEntityIds: StandardPageLayoutMetadataRelatedEntityIds;
}): FlatEntityMaps<FlatPageLayoutFilter> => {
  const myFirstDashboard =
    STANDARD_PAGE_LAYOUT_UNIVERSAL_IDENTIFIERS.myFirstDashboard;

  const ownerFilter: FlatPageLayoutFilter = {
    id: v7(),
    universalIdentifier: myFirstDashboard.filters.owner.universalIdentifier,
    applicationId: twentyStandardApplicationId,
    applicationUniversalIdentifier:
      TWENTY_STANDARD_APPLICATION.universalIdentifier,
    workspaceId,
    pageLayoutId:
      standardPageLayoutMetadataRelatedEntityIds.myFirstDashboard.id,
    pageLayoutUniversalIdentifier: myFirstDashboard.universalIdentifier,
    label: 'Owner',
    icon: null,
    position: 0,
    type: 'RELATION',
    fieldMetadataId: null,
    fieldMetadataUniversalIdentifier: null,
    targetObjectMetadataId:
      standardObjectMetadataRelatedEntityIds.workspaceMember.id,
    targetObjectMetadataUniversalIdentifier:
      STANDARD_OBJECTS.workspaceMember.universalIdentifier,
    defaultValue: null,
    isActive: true,
    overrides: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  return addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: ownerFilter,
    flatEntityMaps: createEmptyFlatEntityMaps(),
  });
};
