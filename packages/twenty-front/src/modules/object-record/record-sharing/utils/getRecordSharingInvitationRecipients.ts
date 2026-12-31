import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';

import { type RecordSharingInvitationRecipient } from '@/object-record/record-sharing/types/RecordSharingInvitationRecipient';
import { type Sharing } from '@/object-record/record-sharing/types/Sharing';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { RecordSharePrincipalType } from '~/generated-metadata/graphql';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

export const getRecordSharingInvitationRecipients = ({
  workspaceMembers,
  shares,
  roles,
  roleLabel,
}: {
  workspaceMembers: PartialWorkspaceMember[];
  shares: Sharing<string>['shares'];
  roles: Sharing<string>['roles'];
  roleLabel: string;
}): RecordSharingInvitationRecipient[] => {
  const hasExistingShare = ({
    principalId,
    principalType,
  }: {
    principalId: string;
    principalType: RecordSharePrincipalType;
  }) =>
    shares.some(
      (share) =>
        share.principalId === principalId &&
        share.principalType === principalType,
    );
  const memberRecipients = workspaceMembers
    .filter(
      (member) =>
        !hasExistingShare({
          principalId: member.id,
          principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
        }),
    )
    .map((member): RecordSharingInvitationRecipient => {
      const label = getWorkspaceMemberNameOrEmail(member);

      return {
        kind: 'workspaceMember',
        id: member.id,
        label,
        description: label === member.userEmail ? undefined : member.userEmail,
        avatarUrl: getAbsoluteImageUrl(member.avatarUrl),
      };
    });
  const roleRecipients = roles
    .filter(
      (role) =>
        !hasExistingShare({
          principalId: role.id,
          principalType: RecordSharePrincipalType.ROLE,
        }),
    )
    .map((role): RecordSharingInvitationRecipient => ({
      kind: 'role',
      id: role.id,
      label: role.label,
      description: roleLabel,
    }));

  return [...memberRecipients, ...roleRecipients];
};
