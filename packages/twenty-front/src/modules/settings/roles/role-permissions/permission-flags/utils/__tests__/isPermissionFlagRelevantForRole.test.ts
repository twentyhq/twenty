import { isPermissionFlagRelevantForRole } from '@/settings/roles/role-permissions/permission-flags/utils/isPermissionFlagRelevantForRole';

const USERS_ONLY_FLAG = {
  isRelevantForUsers: true,
  isRelevantForAgents: false,
  isRelevantForApiKeys: false,
};

describe('isPermissionFlagRelevantForRole', () => {
  it('hides a flag that does not apply to the only kind of assignee', () => {
    expect(
      isPermissionFlagRelevantForRole({
        permissionFlag: USERS_ONLY_FLAG,
        role: {
          canBeAssignedToUsers: false,
          canBeAssignedToAgents: true,
          canBeAssignedToApiKeys: false,
        },
      }),
    ).toBe(false);
  });

  it('shows every flag when the role is open to several kinds of assignees', () => {
    expect(
      isPermissionFlagRelevantForRole({
        permissionFlag: USERS_ONLY_FLAG,
        role: {
          canBeAssignedToUsers: false,
          canBeAssignedToAgents: true,
          canBeAssignedToApiKeys: true,
        },
      }),
    ).toBe(true);
  });

  it('shows every flag when the role is not assignable yet', () => {
    expect(
      isPermissionFlagRelevantForRole({
        permissionFlag: USERS_ONLY_FLAG,
        role: {
          canBeAssignedToUsers: false,
          canBeAssignedToAgents: false,
          canBeAssignedToApiKeys: false,
        },
      }),
    ).toBe(true);
  });
});
