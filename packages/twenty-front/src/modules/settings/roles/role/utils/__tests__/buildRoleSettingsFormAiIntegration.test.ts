import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { buildRoleSettingsFormAiIntegration } from '@/settings/roles/role/utils/buildRoleSettingsFormAiIntegration';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

const ROLES_FLAG = { id: 'roles-id', flag: 'ROLES', roleId: 'role-id' };
const HIDDEN_FLAG = { id: 'hidden-id', flag: 'HIDDEN', roleId: 'role-id' };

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
    layoutPermissionFlags: [
      { key: 'ROLES', name: 'Roles', description: 'Define user roles' },
      { key: 'WORKSPACE', name: 'Workspace', description: '' },
    ],
    logicPermissionFlags: [
      { key: 'IMPORT_CSV', name: 'Import CSV', description: '' },
    ],
    applications: [{ id: 'exa-id', name: 'Exa' }],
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
      hasAllLayoutPermissions: 'false',
      layoutPermissions: ['ROLES'],
      hasAllLogicPermissions: 'true',
      logicPermissions: [],
      canAccessAllApplications: 'false',
      authorizedApplicationIds: [],
    });
  });

  it('should choose the apps the role can use', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      canAccessAllApplications: 'false',
      authorizedApplicationIds: ['exa-id'],
    });

    expect(onUpdate).toHaveBeenCalledWith({
      canAccessAllApplications: false,
      authorizedApplicationIds: ['exa-id'],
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

  it('should list what an agent role can do instead of its all access', () => {
    const { editableFields, values } = buildIntegration({
      role: { canBeAssignedToUsers: false, canBeAssignedToAgents: true },
    });

    expect(editableFields.map(({ name }) => name)).not.toContain(
      'hasAllLogicPermissions',
    );
    expect(values).toMatchObject({
      layoutPermissions: ['ROLES'],
      logicPermissions: ['IMPORT_CSV'],
    });
  });

  it('should turn all access into its permissions when the role becomes one for agents', () => {
    const onUpdate = jest.fn();

    buildIntegration({ onUpdate }).onUpdate({
      assignableTo: ['canBeAssignedToAgents'],
      hasAllLayoutPermissions: 'true',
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
