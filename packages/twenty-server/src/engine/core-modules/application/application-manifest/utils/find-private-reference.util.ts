import { isNonEmptyString } from '@sniptt/guards';

import { type PrivatableReference } from 'src/engine/core-modules/application/application-manifest/types/privatable-reference.type';
import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';

export const findPrivateReference = ({
  flatEntity,
  privatableReferences,
  privateUniversalIdentifiersByMetadataName,
}: {
  flatEntity: Record<string, unknown>;
  privatableReferences: PrivatableReference[];
  privateUniversalIdentifiersByMetadataName: PrivateUniversalIdentifiersByMetadataName;
}):
  | { metadataName: PrivatableMetadataName; universalIdentifier: string }
  | undefined => {
  for (const { metadataName, getUniversalIdentifier } of privatableReferences) {
    const universalIdentifier = getUniversalIdentifier(flatEntity);

    if (
      isNonEmptyString(universalIdentifier) &&
      privateUniversalIdentifiersByMetadataName[metadataName].has(
        universalIdentifier,
      )
    ) {
      return { metadataName, universalIdentifier };
    }
  }

  return undefined;
};
