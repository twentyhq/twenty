import { type AllMetadataName } from 'twenty-shared/metadata';
import { type FormatRecordSerializedRelationProperties } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { mapOverridesRelationIdentifiers } from 'src/engine/metadata-modules/overrides/utils/map-overrides-relation-identifiers.util';

export const fromUniversalOverridesToOverrides = <TOverrides extends object>({
  metadataName,
  universalOverrides,
  allFlatEntityMaps,
}: {
  metadataName: AllMetadataName;
  universalOverrides:
    | AuthoredOverrides<FormatRecordSerializedRelationProperties<TOverrides>>
    | null
    | undefined;
  allFlatEntityMaps: AllFlatEntityMaps;
}): AuthoredOverrides<TOverrides> | null =>
  isDefined(universalOverrides)
    ? mapOverridesRelationIdentifiers<
        FormatRecordSerializedRelationProperties<TOverrides>,
        TOverrides
      >({
        metadataName,
        overrides: universalOverrides,
        sourceKey: 'universalForeignKey',
        targetKey: 'foreignKey',
        resolveIdentifier: ({ relatedMetadataName, identifier }) =>
          findFlatEntityByUniversalIdentifier<
            MetadataFlatEntity<typeof relatedMetadataName>
          >({
            flatEntityMaps:
              allFlatEntityMaps[
                getMetadataFlatEntityMapsKey(relatedMetadataName)
              ],
            universalIdentifier: identifier,
          })?.id,
      })
    : null;
