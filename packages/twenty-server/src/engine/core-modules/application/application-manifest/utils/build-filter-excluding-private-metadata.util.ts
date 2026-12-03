import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { buildPrivateParentLookup } from 'src/engine/core-modules/application/application-manifest/utils/build-private-parent-lookup.util';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

export const buildFilterExcludingPrivateMetadata = ({
  metadataName,
  privateUniversalIdentifiersByMetadataName,
}: {
  metadataName: AllMetadataName;
  privateUniversalIdentifiersByMetadataName?: PrivateUniversalIdentifiersByMetadataName;
}) => {
  if (!isDefined(privateUniversalIdentifiersByMetadataName)) {
    return undefined;
  }

  const privateIdentifiers = isPrivatableMetadataName(metadataName)
    ? privateUniversalIdentifiersByMetadataName[metadataName]
    : undefined;
  const findPrivateParent = buildPrivateParentLookup({
    metadataName,
    privateUniversalIdentifiersByMetadataName,
  });

  if (!privateIdentifiers?.size && !isDefined(findPrivateParent)) {
    return undefined;
  }

  return (flatEntity: MetadataFlatEntity<AllMetadataName>) =>
    !privateIdentifiers?.has(flatEntity.universalIdentifier) &&
    !isDefined(findPrivateParent?.(flatEntity));
};
