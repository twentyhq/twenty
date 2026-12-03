import { isNonEmptyString } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

export const buildPrivateParentLookup = ({
  metadataName,
  privateUniversalIdentifiersByMetadataName,
}: {
  metadataName: AllMetadataName;
  privateUniversalIdentifiersByMetadataName: PrivateUniversalIdentifiersByMetadataName;
}) => {
  const relations = Object.values<{
    metadataName: AllMetadataName;
    universalForeignKey: string;
  } | null>(ALL_MANY_TO_ONE_METADATA_RELATIONS[metadataName])
    .filter(isDefined)
    .flatMap(({ metadataName: parentMetadataName, universalForeignKey }) => {
      if (!isPrivatableMetadataName(parentMetadataName)) {
        return [];
      }

      const privateUniversalIdentifiers =
        privateUniversalIdentifiersByMetadataName[parentMetadataName];

      return privateUniversalIdentifiers.size > 0
        ? [
            {
              parentMetadataName,
              universalForeignKey,
              privateUniversalIdentifiers,
            },
          ]
        : [];
    });

  if (relations.length === 0) {
    return undefined;
  }

  return (flatEntity: Record<string, unknown>) => {
    for (const {
      parentMetadataName,
      universalForeignKey,
      privateUniversalIdentifiers,
    } of relations) {
      const universalIdentifier = flatEntity[universalForeignKey];

      if (
        isNonEmptyString(universalIdentifier) &&
        privateUniversalIdentifiers.has(universalIdentifier)
      ) {
        return { metadataName: parentMetadataName, universalIdentifier };
      }
    }

    return undefined;
  };
};
