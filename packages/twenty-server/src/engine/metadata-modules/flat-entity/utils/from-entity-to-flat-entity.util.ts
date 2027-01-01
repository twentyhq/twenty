import { type AllMetadataName } from 'twenty-shared/metadata';

import { type MetadataFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-flat-entity.type';
import { fromEntityToScalarEntity } from 'src/engine/metadata-modules/flat-entity/utils/from-entity-to-scalar-entity.util';
import { type FromEntityToFlatEntityArgs } from 'src/engine/workspace-cache/types/from-entity-to-flat-entity-args.type';
import { resolveManyToOneRelationIdsToUniversalIdentifiers } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/resolve-many-to-one-relation-ids-to-universal-identifiers.util';

// Covers metadata made only of scalars and many-to-one relations; one-to-many aggregators and serialized relations need their own util
export const fromEntityToFlatEntity = <TMetadataName extends AllMetadataName>(
  args: {
    metadataName: TMetadataName;
  } & FromEntityToFlatEntityArgs<TMetadataName>,
): MetadataFlatEntity<TMetadataName> =>
  ({
    ...fromEntityToScalarEntity({
      metadataName: args.metadataName,
      entity: args.entity,
    }),
    ...resolveManyToOneRelationIdsToUniversalIdentifiers(args),
  }) as unknown as MetadataFlatEntity<TMetadataName>;
