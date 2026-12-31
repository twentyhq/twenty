import { v7 } from 'uuid';

import { STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { i18nLabel } from 'src/engine/workspace-manager/twenty-standard-application/utils/i18n-label.util';

export const buildStandardFlatEventMetadataMaps = ({
  now,
  workspaceId,
  twentyStandardApplicationId,
}: {
  now: string;
  workspaceId: string;
  twentyStandardApplicationId: string;
}): FlatEntityMaps<FlatEventMetadata> => {
  let flatEventMetadataMaps = createEmptyFlatEntityMaps();

  for (const [
    name,
    { universalIdentifier, label, description, icon, schema },
  ] of Object.entries(STANDARD_EVENT_METADATA_DEFINITIONS)) {
    flatEventMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: {
        id: v7(),
        name,
        label: i18nLabel(label),
        description: i18nLabel(description),
        icon,
        schema,
        workspaceId,
        applicationId: twentyStandardApplicationId,
        universalIdentifier,
        applicationUniversalIdentifier:
          TWENTY_STANDARD_APPLICATION.universalIdentifier,
        createdAt: now,
        updatedAt: now,
      },
      flatEntityMaps: flatEventMetadataMaps,
    });
  }

  return flatEventMetadataMaps;
};
