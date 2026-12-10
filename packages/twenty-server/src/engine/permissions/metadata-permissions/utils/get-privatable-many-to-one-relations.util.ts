import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

export const getPrivatableManyToOneRelations = (
  metadataName: AllMetadataName,
): {
  metadataName: PrivatableMetadataName;
  universalForeignKey: string;
}[] =>
  Object.values<{
    metadataName: AllMetadataName;
    universalForeignKey: string;
  } | null>(ALL_MANY_TO_ONE_METADATA_RELATIONS[metadataName]).flatMap(
    (relation) =>
      isDefined(relation) && isPrivatableMetadataName(relation.metadataName)
        ? [
            {
              metadataName: relation.metadataName,
              universalForeignKey: relation.universalForeignKey,
            },
          ]
        : [],
  );
