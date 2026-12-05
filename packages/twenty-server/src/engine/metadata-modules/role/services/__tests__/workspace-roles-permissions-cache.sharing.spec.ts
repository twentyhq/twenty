import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { WorkspaceRolesPermissionsCacheService } from 'src/engine/metadata-modules/role/services/workspace-roles-permissions-cache.service';

const compute = ({
  canAccessAllTools = false,
  canUpdateAllSettings = false,
  hasAiFlag = false,
  canCreateObjectRecords = true,
} = {}) => {
  const service = new WorkspaceRolesPermissionsCacheService();
  return service.computeForCache({
    workspaceId: 'workspace',
    rows: {
      role: [
        {
          id: 'role',
          canAccessAllTools,
          canUpdateAllSettings,
          canCreateAllObjectRecords: true,
          canReadAllObjectRecords: true,
          canUpdateAllObjectRecords: true,
          canSoftDeleteAllObjectRecords: true,
          canDestroyAllObjectRecords: true,
        },
      ],
      objectMetadata: [
        {
          id: 'thread',
          isSystem: true,
          universalIdentifier:
            STANDARD_OBJECTS.agentChatThread.universalIdentifier,
        },
      ],
      objectPermission: {
        byRoleId: new Map([
          ['role', [{ objectMetadataId: 'thread', canCreateObjectRecords }]],
        ]),
      },
      rolePermissionFlag: {
        byRoleId: new Map([
          ['role', hasAiFlag ? [{ permissionFlagId: 'ai' }] : []],
        ]),
      },
      permissionFlag: [
        {
          id: 'ai',
          universalIdentifier: SystemPermissionFlag[PermissionFlagType.AI],
        },
      ],
      fieldPermission: { byRoleId: new Map() },
      rowLevelPermissionPredicate: { byRoleId: new Map() },
      rowLevelPermissionPredicateGroup: { byRoleId: new Map() },
      rowLevelPermissionRule: { byRoleId: new Map() },
      fieldMetadata: [],
    },
  } as never).role.objects.thread;
};

describe('Conversation role permissions', () => {
  it('grants AI tool access through canAccessAllTools', () => {
    expect(compute({ canAccessAllTools: true })).toMatchObject({
      canCreateAllRecords: true,
    });
  });

  it('grants AI tool access through its explicit permission flag', () => {
    expect(compute({ hasAiFlag: true })).toMatchObject({
      canCreateAllRecords: true,
    });
  });

  it('does not infer AI access from settings administration', () => {
    expect(compute({ canUpdateAllSettings: true })).toMatchObject({
      canCreateAllRecords: false,
    });
  });

  it('preserves explicit record operation denials for AI-enabled roles', () => {
    expect(
      compute({ canAccessAllTools: true, canCreateObjectRecords: false }),
    ).toMatchObject({ canCreateAllRecords: false });
  });

  it('never reaches every chat, as chats are reached through rules only', () => {
    expect(compute({ canAccessAllTools: true })).toMatchObject({
      canReadAllRecords: false,
      canUpdateAllRecords: false,
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
    });
  });
});
