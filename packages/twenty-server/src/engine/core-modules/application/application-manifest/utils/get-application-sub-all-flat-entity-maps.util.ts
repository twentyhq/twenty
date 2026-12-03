import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type PrivateUniversalIdentifiersByMetadataName } from 'src/engine/core-modules/application/application-manifest/types/private-universal-identifiers-by-metadata-name.type';
import { buildPrivateParentLookup } from 'src/engine/core-modules/application/application-manifest/utils/build-private-parent-lookup.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getSubAllFlatEntityMapsByApplicationIdsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/get-sub-all-flat-entity-maps-by-application-ids-or-throw.util';
import { restrictFieldMetadataOptionsToSliceOptionRowsThroughMutation } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/restrict-field-metadata-options-to-slice-option-rows-through-mutation.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';

export const getApplicationSubAllFlatEntityMaps = ({
  applicationIds,
  fromAllFlatEntityMaps,
  privateUniversalIdentifiersByMetadataName,
}: {
  applicationIds: string[];
  fromAllFlatEntityMaps: AllFlatEntityMaps;
  privateUniversalIdentifiersByMetadataName?: PrivateUniversalIdentifiersByMetadataName;
}): AllFlatEntityMaps => {
  const applicationSubAllFlatEntityMaps =
    getSubAllFlatEntityMapsByApplicationIdsOrThrow({
      applicationIds,
      metadataNames: Object.values(ALL_METADATA_NAME),
      fromAllFlatEntityMaps,
      getFlatEntityFilter: (metadataName) => {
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

        return (flatEntity) =>
          !privateIdentifiers?.has(flatEntity.universalIdentifier) &&
          !isDefined(findPrivateParent?.(flatEntity));
      },
    });

  restrictFieldMetadataOptionsToSliceOptionRowsThroughMutation({
    allFlatEntityMapsToMutate: applicationSubAllFlatEntityMaps,
  });

  return applicationSubAllFlatEntityMaps as AllFlatEntityMaps;
};
