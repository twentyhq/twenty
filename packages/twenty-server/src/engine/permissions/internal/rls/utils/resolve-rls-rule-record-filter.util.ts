/* @license Enterprise */

import {
  type ObjectRecordsOperationType,
  type RecordGqlOperationFilter,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type PermissionsMetadataMaps } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { findRlsRulesAccessingOperation } from 'src/engine/permissions/internal/rls/utils/find-rls-rules-accessing-operation.util';
import { buildMemberFieldValuesOrThrow } from 'src/engine/permissions/internal/rls/utils/build-member-field-values-or-throw.util';
import {
  buildRlsRecordFilter,
  type RlsRule,
} from 'src/engine/permissions/internal/rls/utils/build-rls-record-filter.util';
import { isPermissionMainPrincipalWorkspaceMember } from 'src/engine/permissions/internal/principal/utils/is-permission-main-principal-workspace-member.util';
import { resolveRlsWorkspaceMember } from 'src/engine/permissions/internal/rls/utils/resolve-rls-workspace-member.util';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

type ResolveRlsRuleRecordFilterArgs = {
  principals: PermissionsPrincipalsWithRolesContext;
  metadataMaps: PermissionsMetadataMaps;
  computedRecordPermissions: RoleRecordsPermissions;
  flatObjectMetadata: FlatObjectMetadata;
};

export const buildRlsRulesRecordFilter = ({
  principals,
  metadataMaps,
  rowLevelPermissionRules,
}: Pick<ResolveRlsRuleRecordFilterArgs, 'principals' | 'metadataMaps'> & {
  rowLevelPermissionRules: RlsRule[];
}): RecordGqlOperationFilter => {
  const workspaceMember = resolveRlsWorkspaceMember({
    principals,
    metadataMaps,
  });

  return buildRlsRecordFilter({
    rowLevelPermissionRules,
    memberFieldValues: buildMemberFieldValuesOrThrow({
      workspaceMember,
      predicates: rowLevelPermissionRules.flatMap(
        ({ predicates }) => predicates,
      ),
      flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
    }),
    currentWorkspaceMemberId: isPermissionMainPrincipalWorkspaceMember(
      principals.mainPrincipal,
    )
      ? principals.mainPrincipal.workspaceMemberId
      : undefined,
    flatFieldMetadataMaps: metadataMaps.flatFieldMetadataMaps,
    flatFieldMetadataOptionMaps: metadataMaps.flatFieldMetadataOptionMaps,
    flatObjectMetadataMaps: metadataMaps.flatObjectMetadataMaps,
  });
};

export const resolveRlsRuleRecordFilter = ({
  operationType,
  ...args
}: ResolveRlsRuleRecordFilterArgs & {
  operationType: ObjectRecordsOperationType;
}): RecordGqlOperationFilter | null => {
  const rowLevelPermissionRules = findRlsRulesAccessingOperation({
    computedRecordPermissions: args.computedRecordPermissions,
    objectMetadataId: args.flatObjectMetadata.id,
    operationType,
  });

  if (!isDefined(rowLevelPermissionRules)) {
    return null;
  }

  return buildRlsRulesRecordFilter({ ...args, rowLevelPermissionRules });
};
