import { isDefined } from 'twenty-shared/utils';

import { CORE_AGENT_RECORD_ACCESS_LEVELS } from '@/object-core/agents/constants/CoreAgentRecordAccessLevels';
import { type CoreAgentRecordAccessLevel } from '@/object-core/agents/types/CoreAgentRecordAccessLevel';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { type RoleManifest } from 'twenty-shared/application';

export const getCoreAgentRecordAccessLevels = ({
  role,
  objectUniversalIdentifier,
  disabledOperations,
}: {
  role: RoleManifest | undefined;
  objectUniversalIdentifier?: string;
  disabledOperations?: SettingsRoleObjectPermissionKey[];
}): CoreAgentRecordAccessLevel[] => {
  if (!isDefined(role)) {
    return [];
  }

  const operations = getObjectOperations({
    role,
    objectUniversalIdentifier,
    disabledOperations,
  });

  return CORE_AGENT_RECORD_ACCESS_LEVELS.filter(({ objectKey }) =>
    operations.includes(objectKey),
  ).map(({ level }) => level);
};
