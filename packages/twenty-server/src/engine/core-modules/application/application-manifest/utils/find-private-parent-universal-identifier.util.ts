import { isNonEmptyString } from '@sniptt/guards';

import { type PrivatableParentRelation } from 'src/engine/core-modules/application/application-manifest/types/privatable-parent-relation.type';
import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';

export const findPrivateParentUniversalIdentifier = ({
  flatEntity,
  privatableParentRelations,
  privateUniversalIdentifiersByMetadataName,
}: {
  flatEntity: Record<string, unknown>;
  privatableParentRelations: PrivatableParentRelation[];
  privateUniversalIdentifiersByMetadataName: PrivateUniversalIdentifiersByMetadataName;
}):
  | { metadataName: PrivatableMetadataName; universalIdentifier: string }
  | undefined => {
  for (const {
    metadataName,
    universalForeignKey,
  } of privatableParentRelations) {
    const parentUniversalIdentifier = flatEntity[universalForeignKey];

    if (
      isNonEmptyString(parentUniversalIdentifier) &&
      privateUniversalIdentifiersByMetadataName[metadataName].has(
        parentUniversalIdentifier,
      )
    ) {
      return { metadataName, universalIdentifier: parentUniversalIdentifier };
    }
  }

  return undefined;
};
