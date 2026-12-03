import { isNonEmptyString } from '@sniptt/guards';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';

export const getAiChatParticipantFirstName = (
  workspaceMember: PartialWorkspaceMember,
) =>
  isNonEmptyString(workspaceMember.name.firstName)
    ? workspaceMember.name.firstName
    : getWorkspaceMemberNameOrEmail(workspaceMember);
