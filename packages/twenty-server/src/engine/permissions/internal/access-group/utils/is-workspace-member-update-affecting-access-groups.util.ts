/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type OrmFlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/orm-flat-field-metadata.type';
import { type RolesRowLevelRulesSummary } from 'src/engine/permissions/internal/rls/types/roles-row-level-rules-summary.type';

export const isWorkspaceMemberUpdateAffectingAccessGroups = ({
  updatedFields,
  rolesRowLevelRulesSummary,
  flatFieldMetadataMaps,
}: {
  updatedFields: string[];
  rolesRowLevelRulesSummary: Pick<
    RolesRowLevelRulesSummary,
    'workspaceMemberBoundPredicates'
  >;
  flatFieldMetadataMaps: FlatEntityMaps<OrmFlatFieldMetadata>;
}): boolean =>
  rolesRowLevelRulesSummary.workspaceMemberBoundPredicates.some(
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
