import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';

type ManyToOneRelation = {
  metadataName: AllMetadataName;
  foreignKey: string;
  universalForeignKey: string;
};

export const getManyToOneRelations = (
  metadataName: AllMetadataName,
): ManyToOneRelation[] =>
  Object.values<ManyToOneRelation | null>(
    ALL_MANY_TO_ONE_METADATA_RELATIONS[metadataName],
  ).filter(isDefined);
