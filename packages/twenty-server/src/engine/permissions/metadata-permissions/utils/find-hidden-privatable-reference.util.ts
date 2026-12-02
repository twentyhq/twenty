import { isDefined } from 'twenty-shared/utils';

import { type HiddenPrivatableUniversalIdentifiers } from 'src/engine/permissions/metadata-permissions/types/hidden-privatable-universal-identifiers.type';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { type PrivatableReference } from 'src/engine/permissions/metadata-permissions/types/privatable-reference.type';

export const findHiddenPrivatableReference = ({
  flatEntity,
  privatableReferences,
  hiddenPrivatableUniversalIdentifiers,
}: {
  flatEntity: Record<string, unknown>;
  privatableReferences: PrivatableReference[];
  hiddenPrivatableUniversalIdentifiers: HiddenPrivatableUniversalIdentifiers;
}):
  | { metadataName: PrivatableMetadataName; universalIdentifier: string }
  | undefined => {
  for (const { metadataName, getUniversalIdentifier } of privatableReferences) {
    const universalIdentifier = getUniversalIdentifier(flatEntity);

    if (
      isDefined(universalIdentifier) &&
      hiddenPrivatableUniversalIdentifiers[metadataName].has(
        universalIdentifier,
      )
    ) {
      return { metadataName, universalIdentifier };
    }
  }

  return undefined;
};
