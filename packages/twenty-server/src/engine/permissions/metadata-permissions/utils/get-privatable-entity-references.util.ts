import { isNonEmptyString } from '@sniptt/guards';
import { type AllMetadataName } from 'twenty-shared/metadata';

import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { getPrivatableManyToOneRelations } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-many-to-one-relations.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

export type UniversalFlatEntity = {
  universalIdentifier: string;
  [key: string]: unknown;
};

export type PrivatableEntityReference = {
  metadataName: PrivatableMetadataName;
  universalIdentifier: string;
};

export const getPrivatableEntityReferences = ({
  metadataName,
  universalFlatEntity,
}: {
  metadataName: AllMetadataName;
  universalFlatEntity: UniversalFlatEntity;
}): PrivatableEntityReference[] => {
  const parentReferences = getPrivatableManyToOneRelations(
    metadataName,
  ).flatMap(({ metadataName: parentMetadataName, universalForeignKey }) => {
    const parentUniversalIdentifier = universalFlatEntity[universalForeignKey];

    return isNonEmptyString(parentUniversalIdentifier)
      ? [
          {
            metadataName: parentMetadataName,
            universalIdentifier: parentUniversalIdentifier,
          },
        ]
      : [];
  });

  return isPrivatableMetadataName(metadataName)
    ? [
        {
          metadataName,
          universalIdentifier: universalFlatEntity.universalIdentifier,
        },
        ...parentReferences,
      ]
    : parentReferences;
};
