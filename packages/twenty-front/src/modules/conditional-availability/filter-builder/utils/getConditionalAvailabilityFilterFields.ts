import { type ConditionalAvailabilityFilterField } from '@/conditional-availability/filter-builder/types/ConditionalAvailabilityFilterField';
import { getConditionalAvailabilityWorkspaceMemberOptions } from '@/conditional-availability/filter-builder/utils/getConditionalAvailabilityWorkspaceMemberOptions';
import { type PartialWorkspaceMember } from '@/settings/roles/types/RoleWithPartialMembers';
import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconPhone, IconUser, IconUserCircle } from 'twenty-ui/icon';
import { type Role } from '~/generated-metadata/graphql';

export const getConditionalAvailabilityFilterFields = ({
  roles,
  workspaceMembers,
}: {
  roles: Pick<Role, 'canBeAssignedToUsers' | 'universalIdentifier' | 'label'>[];
  workspaceMembers: Pick<
    PartialWorkspaceMember,
    'id' | 'name' | 'userEmail' | 'avatarUrl'
  >[];
}): ConditionalAvailabilityFilterField[] => {
  const roleOptions = roles.flatMap((role) =>
    role.canBeAssignedToUsers && isDefined(role.universalIdentifier)
      ? [{ value: role.universalIdentifier, label: role.label }]
      : [],
  );

  const workspaceMemberOptions =
    getConditionalAvailabilityWorkspaceMemberOptions({ workspaceMembers });

  return [
    {
      key: 'currentRole',
      variable: 'currentRole',
      sectionLabel: t`Current user`,
      label: t`Role`,
      Icon: IconUserCircle,
      options: roleOptions,
    },
    {
      key: 'currentWorkspaceMember',
      variable: 'currentWorkspaceMember',
      sectionLabel: t`Current user`,
      label: t`Workspace member`,
      Icon: IconUser,
      options: workspaceMemberOptions,
    },
    {
      key: 'device',
      variable: 'device',
      sectionLabel: t`Device`,
      label: t`Device`,
      Icon: IconPhone,
      options: [
        { value: 'DESKTOP', label: t`Desktop` },
        { value: 'MOBILE', label: t`Mobile` },
      ],
    },
  ];
};
