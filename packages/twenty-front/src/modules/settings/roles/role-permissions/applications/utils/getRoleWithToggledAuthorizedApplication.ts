import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

export const getRoleWithToggledAuthorizedApplication = ({
  role,
  applicationId,
}: {
  role: RoleWithPartialMembers;
  applicationId: string;
}): RoleWithPartialMembers => ({
  ...role,
  authorizedApplicationIds: role.authorizedApplicationIds.includes(
    applicationId,
  )
    ? role.authorizedApplicationIds.filter(
        (authorizedApplicationId) => authorizedApplicationId !== applicationId,
      )
    : [...role.authorizedApplicationIds, applicationId],
});
