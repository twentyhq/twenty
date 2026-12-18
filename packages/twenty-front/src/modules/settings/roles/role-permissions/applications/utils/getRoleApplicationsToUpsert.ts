import { type SettingsRoleApplication } from '@/settings/roles/role-permissions/applications/types/SettingsRoleApplication';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { type RoleApplicationInput } from '~/generated-metadata/graphql';

// Every installed app gets an entry, so none of them follows the switch for apps installed later
export const getRoleApplicationsToUpsert = ({
  role,
  applications,
}: {
  role: Pick<
    RoleWithPartialMembers,
    'roleApplications' | 'canAccessAllApplications'
  >;
  applications: SettingsRoleApplication[];
}): RoleApplicationInput[] =>
  applications.map((application) => ({
    authorizedApplicationId: application.id,
    ...getRoleApplicationAccess({ role, application }),
  }));
