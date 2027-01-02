import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type MetadataEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-entity.type';
import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { type MetadataManyToOneRelatedMetadataNames } from 'src/engine/metadata-modules/flat-entity/types/metadata-many-to-one-related-metadata-names.type';
import { fromEntityToFlatEntity } from 'src/engine/metadata-modules/flat-entity/utils/from-entity-to-flat-entity.util';
import { type FromEntityToFlatEntityArgs } from 'src/engine/workspace-cache/types/from-entity-to-flat-entity-args.type';
import { createIdToUniversalIdentifierMap } from 'src/engine/workspace-cache/utils/create-id-to-universal-identifier-map.util';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

type IdentifierRow = {
  id: string;
  universalIdentifier: string;
  deletedAt?: Date | null;
};

type FlatEntityMapsSourceRows<TMetadataName extends AllMetadataName> = {
  [TName in TMetadataName]: MetadataEntity<TName>[];
} & {
  [
    TName in
      | 'application'
      | Exclude<
          MetadataManyToOneRelatedMetadataNames<TMetadataName>,
          TMetadataName
        >
  ]: IdentifierRow[];
};

export const computeFlatEntityMapsFromRows = <
  TMetadataName extends AllMetadataName,
>({
  metadataName,
  rows,
  excludeDeletedApplications = false,
  toFlatEntity = (args) => fromEntityToFlatEntity({ metadataName, ...args }),
}: {
  metadataName: TMetadataName;
  rows: FlatEntityMapsSourceRows<TMetadataName>;
  excludeDeletedApplications?: boolean;
  toFlatEntity?: (
    args: FromEntityToFlatEntityArgs<TMetadataName>,
  ) => MetadataFlatEntity<TMetadataName>;
}): FlatEntityMaps<MetadataFlatEntity<TMetadataName>> => {
  const { [metadataName]: entities, ...relatedRowsByName } = rows;

  const idToUniversalIdentifierMaps = Object.fromEntries(
    Object.entries<IdentifierRow[]>(relatedRowsByName).map(
      ([relatedName, relatedRows]) => [
        `${relatedName}IdToUniversalIdentifierMap`,
        createIdToUniversalIdentifierMap(
          excludeDeletedApplications && relatedName === 'application'
            ? relatedRows.filter(({ deletedAt }) => !isDefined(deletedAt))
            : relatedRows,
        ),
      ],
    ),
  );

  const flatEntityMaps = createEmptyFlatEntityMaps() as FlatEntityMaps<
    MetadataFlatEntity<TMetadataName>
  >;

  for (const entity of entities) {
    addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
      flatEntity: toFlatEntity({
        entity,
        ...idToUniversalIdentifierMaps,
      } as unknown as FromEntityToFlatEntityArgs<TMetadataName>),
      flatEntityMapsToMutate: flatEntityMaps,
    });
  }

  return flatEntityMaps;
};
