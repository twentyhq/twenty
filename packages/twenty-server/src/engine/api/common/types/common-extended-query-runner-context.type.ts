import { type FeatureFlagKey, type ObjectRecord } from 'twenty-shared/types';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type CommonBaseQueryRunnerContext } from 'src/engine/api/common/types/common-base-query-runner-context.type';
import { type CommonQueryParser } from 'src/engine/api/common/common-query-parsers/common-query.parser';
import { type RecordQueryTimer } from 'src/engine/api/common/common-query-runners/metrics/create-record-query-timer.util';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { type PermissionsPrincipalsWithRolesContext } from 'src/engine/permissions/principal/types/permissions-principals-with-roles-context.type';
import { type RecordReadRestrictions } from 'src/engine/permissions/types/record-read-restrictions.type';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';

export type CommonExtendedQueryRunnerContext = Omit<
  CommonBaseQueryRunnerContext,
  'authContext'
> & {
  authContext: WorkspaceAuthContext;
  repository: WorkspaceRepository<ObjectRecord>;
  commonQueryParser: CommonQueryParser;
  measureQueryPhase: RecordQueryTimer;
  featureFlagsMap: Record<FeatureFlagKey, boolean>;
  flatFieldMetadataOptionMaps: FlatFieldMetadataOptionMaps;
  permissionsPrincipals: PermissionsPrincipalsWithRolesContext | undefined;
  recordReadRestrictions: RecordReadRestrictions;
};
