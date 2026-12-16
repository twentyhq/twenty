import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { buildRoleSettingsFormAiIntegration } from '@/settings/roles/role/utils/buildRoleSettingsFormAiIntegration';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

const ROLES_FLAG = { id: 'roles-id', flag: 'ROLES', roleId: 'role-id' };
const HIDDEN_FLAG = { id: 'hidden-id', flag: 'HIDDEN', roleId: 'role-id' };

const buildIntegration = ({
  role,
  onUpdate = jest.fn(),
}: {
  role?: Partial<RoleWithPartialMembers>;
  onUpdate?: jest.Mock;
} = {}) =>
  buildRoleSettingsFormAiIntegration({
    role: {
      ...DEFAULT_SETTINGS_DRAFT_ROLE,
      id: 'role-id',
      label: 'Sales',
      icon: 'IconUser',
      canBeAssignedToUsers: true,
      canReadAllObjectRecords: true,
      canAccessAllTools: true,
      permissionFlags: [ROLES_FLAG, HIDDEN_FLAG],
      ...role,
    },
    isNewRole: false,
    layoutPermissionFlags: [
      { key: 'ROLES', name: 'Roles', description: 'Define user roles' },
      { key: 'WORKSPACE', name: 'Workspace', description: '' },
    ],
    logicPermissionFlags: [
      { key: 'IMPORT_CSV', name: 'Import CSV', description: '' },
    ],
    onUpdate,
  });

describe('buildRoleSettingsFormAiIntegration', () => {
  it('should give what the role can do now', () => {
    expect(buildIntegration().values).toEqual({
      label: 'Sales',
      icon: 'IconUser',
      description: null,
      assignableTo: ['canBeAssignedToUsers'],
      recordPermissions: ['canReadObjectRecords'],
      hasAllLayoutPermissions: 'false',
      layoutPermissions: ['ROLES'],
      hasAllLogicPermissions: 'true',
      logicPermissions: [],
    });
  });

  it('should add See to the record permissions that need it', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      recordPermissions: ['canUpdateObjectRecords'],
    });

    expect(onUpdate).toHaveBeenCalledWith({
      canReadAllObjectRecords: true,
      canUpdateAllObjectRecords: true,
      canSoftDeleteAllObjectRecords: false,
      canDestroyAllObjectRecords: false,
    });
  });

  it('should keep the permission flags the form does not list', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      layoutPermissions: ['WORKSPACE'],
      logicPermissions: ['IMPORT_CSV'],
      hasAllLogicPermissions: 'false',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      canAccessAllTools: false,
      permissionFlags: [
        HIDDEN_FLAG,
        expect.objectContaining({ flag: 'WORKSPACE', roleId: 'role-id' }),
        expect.objectContaining({ flag: 'IMPORT_CSV', roleId: 'role-id' }),
      ],
    });
  });

  it('should leave the other list alone when one changes', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      logicPermissions: ['IMPORT_CSV'],
    });

    expect(onUpdate).toHaveBeenCalledWith({
      permissionFlags: [
        ROLES_FLAG,
        HIDDEN_FLAG,
        expect.objectContaining({ flag: 'IMPORT_CSV' }),
      ],
    });
  });

  it('should report a missing name', () => {
    expect(
      buildIntegration({ role: { label: '' } }).validationErrors,
    ).toHaveLength(1);
  });
});
