import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ALL_ONE_TO_MANY_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-one-to-many-metadata-relations.constant';
import { getUniversalFlatEntityEmptyForeignKeyAggregators } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/reset-universal-flat-entity-foreign-key-aggregators.util';

export const getFlatEntityEmptyForeignKeyAggregators = (
  metadataName: AllMetadataName,
): Record<string, string[]> => ({
  ...getUniversalFlatEntityEmptyForeignKeyAggregators({ metadataName }),
  ...Object.fromEntries(
    Object.values<{ flatEntityForeignKeyAggregator: string } | null>(
      ALL_ONE_TO_MANY_METADATA_RELATIONS[metadataName],
    )
      .filter(isDefined)
      .map(({ flatEntityForeignKeyAggregator }) => [
        flatEntityForeignKeyAggregator,
        [],
      ]),
  ),
});
