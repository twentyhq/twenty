import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { CORE_AGENT_RECORD_ACCESS_LEVELS } from '@/object-core/agents/constants/CoreAgentRecordAccessLevels';
import { type CoreAgentRecordAccessLevel } from '@/object-core/agents/types/CoreAgentRecordAccessLevel';
import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';
import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';

export const getRoleWithCoreAgentRecordAccessLevel = ({
  role,
  level,
  isEnabled,
  objectUniversalIdentifier,
}: {
  role: RoleManifest;
  level: CoreAgentRecordAccessLevel;
  isEnabled: boolean;
  objectUniversalIdentifier?: string;
}): RoleManifest => {
  const changedOperations = CORE_AGENT_RECORD_ACCESS_LEVELS.filter(
    (levelConfig) =>
      levelConfig.level === level ||
      (isEnabled && levelConfig.level === 'see') ||
      (!isEnabled && level === 'see'),
  ).map(({ objectKey }) => objectKey);
  const operations = isEnabled ? changedOperations : [];

  return isDefined(objectUniversalIdentifier)
    ? getRoleWithObjectOperations({
        role,
        objectUniversalIdentifier,
        operations,
        changedOperations,
      })
    : {
        ...role,
        recordsPermissions: getRecordsGrantWithOperations({
          recordsGrant: role.recordsPermissions,
          operations,
          changedOperations,
        }),
      };
};
