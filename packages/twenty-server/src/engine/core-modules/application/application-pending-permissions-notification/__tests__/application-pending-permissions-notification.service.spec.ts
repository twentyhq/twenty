import { Test, type TestingModule } from '@nestjs/testing';

import { type ApprovedPermissions } from 'twenty-shared/application';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { ApplicationPendingPermissionsNotificationService } from 'src/engine/core-modules/application/application-pending-permissions-notification/application-pending-permissions-notification.service';
import { AgentInboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-inbox.service';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-id';
const APPLICATION = { id: 'application-id', name: 'Recorder' };
const EVENT = {
  workspaceId: WORKSPACE_ID,
  applicationId: APPLICATION.id,
  version: '2.0.0',
};

const PENDING_PERMISSIONS: ApprovedPermissions = {
  recordsPermissions: {
    canReadAllRecords: true,
    canCreateAllRecords: false,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    objects: [],
  },
  canUpdateAllSettings: false,
  canAccessAllTools: false,
  canAccessAllAgentChatChannels: false,
  permissionFlagUniversalIdentifiers: [],
};

const MEMBERS = ['admin', 'apps-only', 'no-ai'].map((name) => ({
  id: `${name}-member-id`,
  userId: `${name}-user-id`,
}));

const PERMISSION_FLAGS_BY_USER_WORKSPACE_ID: Record<
  string,
  PermissionFlagType[]
> = {
  'admin-user-workspace-id': [
    PermissionFlagType.APPLICATIONS,
    PermissionFlagType.ROLES,
    PermissionFlagType.AI,
  ],
  'apps-only-user-workspace-id': [
    PermissionFlagType.APPLICATIONS,
    PermissionFlagType.AI,
  ],
  'no-ai-user-workspace-id': [
    PermissionFlagType.APPLICATIONS,
    PermissionFlagType.ROLES,
  ],
};

const ENABLED_FEATURE_FLAGS = {
  [FeatureFlagKey.IS_APPLICATION_GRANT_APPROVAL_ENABLED]: true,
  [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED]: true,
};

describe('ApplicationPendingPermissionsNotificationService', () => {
  let service: ApplicationPendingPermissionsNotificationService;
  let sendMessage: jest.Mock;
  let findPendingPermissions: jest.Mock;
  let featureFlagsMap: Partial<Record<FeatureFlagKey, boolean>>;

  beforeEach(async () => {
    sendMessage = jest.fn().mockResolvedValue(undefined);
    findPendingPermissions = jest.fn().mockResolvedValue(PENDING_PERMISSIONS);
    featureFlagsMap = { ...ENABLED_FEATURE_FLAGS };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApplicationPendingPermissionsNotificationService,
        {
          provide: ApplicationGrantRoleService,
          useValue: { findPendingPermissions },
        },
        {
          provide: WorkspaceCacheService,
          useValue: {
            getOrRecompute: jest.fn(async () => ({
              featureFlagsMap,
              flatApplicationMaps: { byId: { [APPLICATION.id]: APPLICATION } },
              flatObjectMetadataMaps: { byUniversalIdentifier: {} },
              flatWorkspaceMemberMaps: {
                byId: Object.fromEntries(
                  MEMBERS.map((member) => [member.id, member]),
                ),
                userWorkspaceIdByUserId: Object.fromEntries(
                  MEMBERS.map((member) => [
                    member.userId,
                    member.userId.replace('user-id', 'user-workspace-id'),
                  ]),
                ),
              },
            })),
          },
        },
        {
          provide: SettingPermissionsService,
          useValue: {
            userWorkspaceHasPermissionFlag: jest.fn(
              async ({
                userWorkspaceId,
                permissionFlag,
              }: {
                userWorkspaceId: string;
                permissionFlag: PermissionFlagType;
              }) =>
                (
                  PERMISSION_FLAGS_BY_USER_WORKSPACE_ID[userWorkspaceId] ?? []
                ).includes(permissionFlag),
            ),
          },
        },
        { provide: AgentInboxService, useValue: { sendMessage } },
      ],
    }).compile();

    service = module.get(ApplicationPendingPermissionsNotificationService);
  });

  it('sends one notice per version to members who can approve', async () => {
    await service.notifyApprovers(EVENT);

    expect(sendMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceId: WORKSPACE_ID,
        sender: { type: 'application', application: APPLICATION },
        input: expect.objectContaining({
          workspaceMemberIds: ['admin-member-id'],
          threadKey: 'pending-permissions',
          idempotencyKey: '2.0.0',
          text: expect.stringContaining('- Read all records'),
        }),
      }),
    );
  });

  it.each([
    FeatureFlagKey.IS_APPLICATION_GRANT_APPROVAL_ENABLED,
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  ])('sends nothing when %s is off', async (featureFlag) => {
    featureFlagsMap[featureFlag] = false;

    await service.notifyApprovers(EVENT);

    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('sends nothing once the permissions are approved', async () => {
    findPendingPermissions.mockResolvedValue(null);

    await service.notifyApprovers(EVENT);

    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('does not throw when the inbox refuses the message', async () => {
    sendMessage.mockRejectedValue(new Error('inbox unavailable'));

    await expect(service.notifyApprovers(EVENT)).resolves.toBeUndefined();
  });
});
