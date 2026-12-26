import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { buildRoleSettingsFormAiIntegration } from '@/settings/roles/role/utils/buildRoleSettingsFormAiIntegration';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

const ROLES_FLAG = {
  id: 'roles-id',
  permissionFlagUniversalIdentifier: 'ROLES',
  roleId: 'role-id',
};
const HIDDEN_FLAG = {
  id: 'hidden-id',
  permissionFlagUniversalIdentifier: 'HIDDEN',
  roleId: 'role-id',
};
const EXA = {
  id: 'exa-id',
  universalIdentifier: 'exa',
  name: 'Exa',
};
const LINKEDIN = {
  id: 'linkedin-id',
  universalIdentifier: 'linkedin',
  name: 'LinkedIn',
};
const CUSTOM = {
  id: 'custom-id',
  universalIdentifier: 'workspace-custom',
  name: 'Custom',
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
      {
        universalIdentifier: 'ROLES',
        label: 'Roles',
        description: 'Define user roles',
      },
      { universalIdentifier: 'WORKSPACE', label: 'Workspace', description: '' },
    ],
    actionPermissionFlags: [
      {
        universalIdentifier: 'IMPORT_CSV',
        label: 'Import CSV',
        description: '',
      },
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
            authorizedApplicationUniversalIdentifier: 'linkedin',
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
          authorizedApplicationUniversalIdentifier: 'linkedin',
          canAccessAllPermissionFlags: false,
        }),
        expect.objectContaining({
          authorizedApplicationUniversalIdentifier: 'exa',
          canAccessApplication: true,
          canAccessAllPermissionFlags: true,
        }),
      ],
    });
  });

  it('should change only the default when all apps changes', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      canAccessAllApplications: 'true',
    });

    expect(onUpdate).toHaveBeenCalledWith({
      canAccessAllApplications: true,
      roleApplications: [],
    });
  });

  it('should set its own access only on an app that differs from the default, the workspace app included', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      canAccessAllApplications: 'true',
      usableApplicationIds: ['exa-id'],
    });

    expect(onUpdate).toHaveBeenCalledWith({
      canAccessAllApplications: true,
      roleApplications: [
        expect.objectContaining({
          authorizedApplicationUniversalIdentifier: 'linkedin',
          canAccessApplication: false,
        }),
        expect.objectContaining({
          authorizedApplicationUniversalIdentifier: 'workspace-custom',
          canAccessApplication: false,
        }),
      ],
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
        expect.objectContaining({
          permissionFlagUniversalIdentifier: 'WORKSPACE',
          roleId: 'role-id',
        }),
        expect.objectContaining({
          permissionFlagUniversalIdentifier: 'IMPORT_CSV',
          roleId: 'role-id',
        }),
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
        expect.objectContaining({
          permissionFlagUniversalIdentifier: 'IMPORT_CSV',
        }),
      ],
    });
  });

  it('should offer the all access of an agent role only while it is on', () => {
    const { editableFields, values } = buildIntegration({
      role: { canBeAssignedToUsers: false, canBeAssignedToAgents: true },
    });
    const editableFieldNames = editableFields.map(({ name }) => name);

    expect(editableFieldNames).toContain('hasAllActions');
    expect(editableFieldNames).not.toContain('hasAllSettingsPages');
    expect(values).toMatchObject({
      hasAllActions: 'true',
      settingsPages: ['ROLES'],
      actions: [],
    });
  });

  it('should keep all access when the role becomes one for agents', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      assignableTo: ['canBeAssignedToAgents'],
    });

    expect(onUpdate).toHaveBeenCalledWith({
      canBeAssignedToUsers: false,
      canBeAssignedToAgents: true,
      canBeAssignedToApiKeys: false,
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
            universalIdentifier: 'rule-id',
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
