import { fromEntityToScalarEntity } from 'src/engine/metadata-modules/flat-entity/utils/from-entity-to-scalar-entity.util';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { fromEntityOverridesToFlatEntityOverrides } from 'src/engine/metadata-modules/overrides/utils/from-entity-overrides-to-flat-entity-overrides.util';
import { type FromEntityToFlatEntityArgs } from 'src/engine/workspace-cache/types/from-entity-to-flat-entity-args.type';
import { resolveManyToOneRelationIdsToUniversalIdentifiers } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-many-to-one-relation-ids-to-universal-identifiers.util';

export const fromViewFilterEntityToFlatViewFilter = (
  args: FromEntityToFlatEntityArgs<'viewFilter'>,
): FlatViewFilter => {
  const { entity: viewFilterEntity } = args;

  const viewFilterScalarEntity = fromEntityToScalarEntity({
    metadataName: 'viewFilter',
    entity: viewFilterEntity,
  });

  const relationUniversalIdentifiers =
    resolveManyToOneRelationIdsToUniversalIdentifiers({
      metadataName: 'viewFilter',
      ...args,
    });

  const flatEntityOverrides = fromEntityOverridesToFlatEntityOverrides({
    metadataName: 'viewFilter',
    overrides: viewFilterEntity.overrides,
    resolveUniversalIdentifier: ({ relatedMetadataName, identifier }) =>
      (relatedMetadataName === 'viewFilterGroup'
        ? args.viewFilterGroupIdToUniversalIdentifierMap
        : args.fieldMetadataIdToUniversalIdentifierMap
      ).get(identifier),
  });

  return {
    ...viewFilterScalarEntity,
    ...relationUniversalIdentifiers,
    ...flatEntityOverrides,
  };
};
