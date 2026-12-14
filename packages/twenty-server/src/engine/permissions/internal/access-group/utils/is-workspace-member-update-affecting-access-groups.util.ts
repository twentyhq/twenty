/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type RlsWorkspaceMemberPredicates } from 'src/engine/permissions/internal/rls/types/rls-workspace-member-predicates.type';

export const isWorkspaceMemberUpdateAffectingAccessGroups = ({
  updatedFields,
  rlsWorkspaceMemberPredicates,
  flatFieldMetadataMaps,
}: {
  updatedFields: string[];
  rlsWorkspaceMemberPredicates: Pick<RlsWorkspaceMemberPredicates, 'bound'>;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): boolean =>
  rlsWorkspaceMemberPredicates.bound.some(
    ({
      workspaceMemberFieldMetadataId,
      workspaceMemberRelationFieldMetadataId,
    }) => {
      if (isDefined(workspaceMemberRelationFieldMetadataId)) {
        return false;
      }

      const name = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: workspaceMemberFieldMetadataId,
        flatEntityMaps: flatFieldMetadataMaps,
      })?.name;

      return (
        isDefined(name) &&
        (updatedFields.includes(name) ||
          updatedFields.includes(
            computeMorphOrRelationFieldJoinColumnName({ name }),
          ))
      );
    },
  );
