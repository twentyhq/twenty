import { fromEntityToScalarEntity } from 'src/engine/metadata-modules/flat-entity/utils/from-entity-to-scalar-entity.util';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { fromEntityOverridesToFlatEntityOverrides } from 'src/engine/metadata-modules/overrides/utils/from-entity-overrides-to-flat-entity-overrides.util';
import { type FromEntityToFlatEntityArgs } from 'src/engine/workspace-cache/types/from-entity-to-flat-entity-args.type';
import { resolveManyToOneRelationIdsToUniversalIdentifiers } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-many-to-one-relation-ids-to-universal-identifiers.util';

export const fromViewSortEntityToFlatViewSort = (
  args: FromEntityToFlatEntityArgs<'viewSort'>,
): FlatViewSort => {
  const { entity: viewSortEntity } = args;

  const viewSortScalarEntity = fromEntityToScalarEntity({
    metadataName: 'viewSort',
    entity: viewSortEntity,
  });

  const relationUniversalIdentifiers =
    resolveManyToOneRelationIdsToUniversalIdentifiers({
      metadataName: 'viewSort',
      ...args,
    });

  const flatEntityOverrides = fromEntityOverridesToFlatEntityOverrides({
    metadataName: 'viewSort',
    overrides: viewSortEntity.overrides,
    resolveUniversalIdentifier: ({ identifier }) =>
      args.fieldMetadataIdToUniversalIdentifierMap.get(identifier),
  });

  return {
    ...viewSortScalarEntity,
    ...relationUniversalIdentifiers,
    ...flatEntityOverrides,
  };
};
