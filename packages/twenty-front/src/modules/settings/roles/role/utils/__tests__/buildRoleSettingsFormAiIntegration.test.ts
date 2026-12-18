import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { buildRoleSettingsFormAiIntegration } from '@/settings/roles/role/utils/buildRoleSettingsFormAiIntegration';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

const ROLES_FLAG = { id: 'roles-id', flag: 'ROLES', roleId: 'role-id' };
const HIDDEN_FLAG = { id: 'hidden-id', flag: 'HIDDEN', roleId: 'role-id' };
const EXA = { id: 'exa-id', name: 'Exa', isWorkspaceCustomApplication: false };
const LINKEDIN = {
  id: 'linkedin-id',
  name: 'LinkedIn',
  isWorkspaceCustomApplication: false,
};
const CUSTOM = {
  id: 'custom-id',
  name: 'Custom',
  isWorkspaceCustomApplication: true,
};

const buildIntegration = ({
  role,
  isAiChatInboxEnabled = false,
  onUpdate = jest.fn(),
}: {
  role?: Partial<RoleWithPartialMembers>;
  isAiChatInboxEnabled?: boolean;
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
    settingsPagePermissionFlags: [
      { key: 'ROLES', name: 'Roles', description: 'Define user roles' },
      { key: 'WORKSPACE', name: 'Workspace', description: '' },
    ],
    actionPermissionFlags: [
      { key: 'IMPORT_CSV', name: 'Import CSV', description: '' },
    ],
    applications: [EXA, LINKEDIN, CUSTOM],
    objectMetadataItems: [
      { id: 'company-id', labelPlural: 'Companies' },
      { id: 'attachment-id', labelPlural: 'Attachments' },
    ],
    isAiChatInboxEnabled,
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
      hasAllSettingsPages: 'false',
      settingsPages: ['ROLES'],
      hasAllActions: 'true',
      actions: [],
      canAccessAllApplications: 'false',
      usableApplicationIds: [],
    });
  });

  it('should turn on an app with all its permissions and leave the others alone', () => {
    const onUpdate = jest.fn();

    buildIntegration({
      role: {
        roleApplications: [
          {
            id: 'linkedin-entry-id',
            roleId: 'role-id',
            authorizedApplicationId: 'linkedin-id',
            canAccessApplication: true,
            canAccessAllPermissionFlags: false,
          },
        ],
      },
      onUpdate,
    }).onUpdate({ usableApplicationIds: ['exa-id', 'linkedin-id'] });

    expect(onUpdate).toHaveBeenCalledWith({
      canAccessAllApplications: false,
      roleApplications: [
        expect.objectContaining({
          authorizedApplicationId: 'linkedin-id',
          canAccessAllPermissionFlags: false,
        }),
        expect.objectContaining({
          authorizedApplicationId: 'exa-id',
          canAccessApplication: true,
          canAccessAllPermissionFlags: true,
        }),
      ],
    });
  });

  it('should keep the installed apps as they are when apps installed later change', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      canAccessAllApplications: 'true',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      canAccessAllApplications: true,
      roleApplications: [EXA, LINKEDIN, CUSTOM].map(({ id }) =>
        expect.objectContaining({
          authorizedApplicationId: id,
          canAccessApplication: id === CUSTOM.id,
          canAccessAllPermissionFlags: false,
        }),
      ),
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
      settingsPages: ['WORKSPACE'],
      actions: ['IMPORT_CSV'],
      hasAllActions: 'false',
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
      actions: ['IMPORT_CSV'],
    });

    expect(onUpdate).toHaveBeenCalledWith({
      permissionFlags: [
        ROLES_FLAG,
        HIDDEN_FLAG,
        expect.objectContaining({ flag: 'IMPORT_CSV' }),
      ],
    });
  });

  it('should list what an agent role can do instead of its all access', () => {
    const { editableFields, values } = buildIntegration({
      role: { canBeAssignedToUsers: false, canBeAssignedToAgents: true },
    });

    expect(editableFields.map(({ name }) => name)).not.toContain(
      'hasAllActions',
    );
    expect(values).toMatchObject({
      settingsPages: ['ROLES'],
      actions: ['IMPORT_CSV'],
    });
  });

  it('should turn all access into its permissions when the role becomes one for agents', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      assignableTo: ['canBeAssignedToAgents'],
      hasAllSettingsPages: 'true',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      canBeAssignedToUsers: false,
      canBeAssignedToAgents: true,
      canBeAssignedToApiKeys: false,
      canUpdateAllSettings: false,
      canAccessAllTools: false,
      permissionFlags: [
        ROLES_FLAG,
        HIDDEN_FLAG,
        expect.objectContaining({ flag: 'WORKSPACE' }),
        expect.objectContaining({ flag: 'IMPORT_CSV' }),
      ],
    });
  });

  it('should give the objects that have their own access', () => {
    const { context } = buildIntegration({
      role: {
        objectPermissions: [
          {
            objectMetadataId: 'attachment-id',
            canReadObjectRecords: false,
            canUpdateObjectRecords: false,
            canSoftDeleteObjectRecords: false,
            canDestroyObjectRecords: false,
          },
        ],
        rowLevelPermissionRules: [
          {
            id: 'rule-id',
            objectMetadataId: 'attachment-id',
            canReadRecords: true,
            canCreateRecords: false,
            canUpdateRecords: false,
            canSoftDeleteRecords: true,
            canDestroyRecords: false,
          },
        ],
      },
    });

    expect(context.objectsWithOwnAccess).toEqual([
      {
        object: 'Attachments',
        allRecords: [],
        someRecords: [['canReadObjectRecords', 'canSoftDeleteObjectRecords']],
      },
    ]);
  });

  it('should say when the role opens every inbox channel', () => {
    const role = { canAccessAllInboxChannels: true };

    expect(
      buildIntegration({ role, isAiChatInboxEnabled: true }).context,
    ).toMatchObject({ opensEveryInboxChannel: true });
    expect(buildIntegration({ role }).context).not.toHaveProperty(
      'opensEveryInboxChannel',
    );
  });

  it('should report a missing name', () => {
    expect(
      buildIntegration({ role: { label: '' } }).validationErrors,
    ).toHaveLength(1);
  });
});
