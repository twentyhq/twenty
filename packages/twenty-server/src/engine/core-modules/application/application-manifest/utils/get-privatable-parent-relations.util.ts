import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type PrivatableParentRelation } from 'src/engine/core-modules/application/application-manifest/types/privatable-parent-relation.type';
import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

export const getPrivatableParentRelations = ({
  metadataName,
  privateUniversalIdentifiersByMetadataName,
}: {
  metadataName: AllMetadataName;
  privateUniversalIdentifiersByMetadataName: PrivateUniversalIdentifiersByMetadataName;
}): PrivatableParentRelation[] =>
  Object.values(ALL_MANY_TO_ONE_METADATA_RELATIONS[metadataName])
    .filter(
      (relation): relation is PrivatableParentRelation =>
        isDefined(relation) && isPrivatableMetadataName(relation.metadataName),
    )
    .filter(
      (relation) =>
        privateUniversalIdentifiersByMetadataName[relation.metadataName].size >
        0,
    );
