import { matchPath } from 'react-router-dom';
import { type ChatReferenceIdentity } from 'twenty-shared/ai';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getSettingsRoutePattern } from '@/ai-chat/message-content/utils/getSettingsRoutePattern';

export const getSettingsEntityChatReferenceIdentity = (
  pathname: string,
): ChatReferenceIdentity | null => {
  const roleId = matchPath(
    getSettingsRoutePattern(SettingsPath.RoleDetail),
    pathname,
  )?.params.roleId;

  if (isDefined(roleId)) {
    return { kind: 'role', roleId };
  }

  const applicationId = matchPath(
    getSettingsRoutePattern(SettingsPath.ApplicationDetail),
    pathname,
  )?.params.applicationId;

  if (isDefined(applicationId) && applicationId !== 'available') {
    return { kind: 'app', applicationId };
  }

  const skillId = matchPath(
    getSettingsRoutePattern(SettingsPath.AiSkillDetail),
    pathname,
  )?.params.skillId;

  return isDefined(skillId) ? { kind: 'skill', skillId } : null;
};
