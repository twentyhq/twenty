import { Test } from '@nestjs/testing';

import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { type FeatureFlagMap } from 'src/engine/core-modules/feature-flag/interfaces/feature-flag-map.interface';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { AccessPolicyService } from 'src/engine/guards/access-policy/access-policy.service';
import { AGENT_CHAT_CHANNEL_SETTINGS_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-channel-settings-access-policy.constant';
import { PAGE_LAYOUT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/constants/page-layout-read-access-policy.constant';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { ROLE_ASSIGNMENT_ACCESS_POLICY } from 'src/engine/metadata-modules/role/constants/role-assignment-access-policy.constant';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

const MEMBER_AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: 'workspace-id' },
  user: { id: 'user-id' },
  userWorkspaceId: 'user-workspace-id',
  workspaceMemberId: 'workspace-member-id',
  workspaceMember: { id: 'workspace-member-id' },
  userSessionVariant: 'standard',
} as WorkspaceAuthContext;

const API_KEY_AUTH_CONTEXT = {
  type: 'apiKey',
  workspace: { id: 'workspace-id' },
  apiKey: { id: 'api-key-id' },
} as WorkspaceAuthContext;

const buildFeatureFlagsMap = (
  enabledFeatureFlags: FeatureFlagKey[] = [],
): FeatureFlagMap =>
  Object.fromEntries(
    Object.values(FeatureFlagKey).map((featureFlag) => [
      featureFlag,
      enabledFeatureFlags.includes(featureFlag),
    ]),
  ) as FeatureFlagMap;

const buildService = async (grantedPermissionFlags: PermissionFlagType[]) => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      AccessPolicyService,
      {
        provide: SettingPermissionsService,
        useValue: {
          hasPermissionFlag: jest.fn(
            async ({
              permissionFlag,
            }: {
              permissionFlag: PermissionFlagType;
            }) => grantedPermissionFlags.includes(permissionFlag),
          ),
        },
      },
      { provide: FeatureFlagService, useValue: {} },
    ],
  }).compile();

  return moduleRef.get(AccessPolicyService);
};

describe('AccessPolicyService.evaluateToolAccessPolicy', () => {
  it('should be satisfied when the role holds every required permission', async () => {
    const service = await buildService([PermissionFlagType.LAYOUTS]);

    expect(
      await service.evaluateToolAccessPolicy({
        accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
        authContext: MEMBER_AUTH_CONTEXT,
        featureFlagsMap: buildFeatureFlagsMap(),
      }),
    ).toEqual({ status: 'satisfied' });
  });

  it('should be satisfied by a policy that requires no permission', async () => {
    const service = await buildService([]);

    expect(
      await service.evaluateToolAccessPolicy({
        accessPolicy: PAGE_LAYOUT_READ_ACCESS_POLICY,
        authContext: MEMBER_AUTH_CONTEXT,
        featureFlagsMap: buildFeatureFlagsMap(),
      }),
    ).toEqual({ status: 'satisfied' });
  });

  it('should name the permissions the role lacks', async () => {
    const service = await buildService([PermissionFlagType.AI]);

    expect(
      await service.evaluateToolAccessPolicy({
        accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
        authContext: MEMBER_AUTH_CONTEXT,
        featureFlagsMap: buildFeatureFlagsMap(),
      }),
    ).toEqual({
      status: 'missingPermissionFlags',
      missingPermissionFlags: [PermissionFlagType.LAYOUTS],
    });
    expect(
      await service.evaluateToolAccessPolicy({
        accessPolicy: AGENT_CHAT_CHANNEL_SETTINGS_ACCESS_POLICY,
        authContext: MEMBER_AUTH_CONTEXT,
        featureFlagsMap: buildFeatureFlagsMap([
          FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        ]),
      }),
    ).toEqual({
      status: 'missingPermissionFlags',
      missingPermissionFlags: [PermissionFlagType.AI_SETTINGS],
    });
  });

  it('should not name a permission for a tool behind a disabled feature flag', async () => {
    const service = await buildService([]);

    expect(
      await service.evaluateToolAccessPolicy({
        accessPolicy: AGENT_CHAT_CHANNEL_SETTINGS_ACCESS_POLICY,
        authContext: MEMBER_AUTH_CONTEXT,
        featureFlagsMap: buildFeatureFlagsMap(),
      }),
    ).toEqual({ status: 'closedToCaller' });
  });

  it('should not name a permission for a tool closed to the kind of caller', async () => {
    const service = await buildService([]);

    expect(
      await service.evaluateToolAccessPolicy({
        accessPolicy: ROLE_ASSIGNMENT_ACCESS_POLICY,
        authContext: API_KEY_AUTH_CONTEXT,
        featureFlagsMap: buildFeatureFlagsMap(),
      }),
    ).toEqual({ status: 'closedToCaller' });
    expect(
      await service.evaluateToolAccessPolicy({
        accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
        authContext: undefined,
        featureFlagsMap: buildFeatureFlagsMap(),
      }),
    ).toEqual({ status: 'closedToCaller' });
  });

  it('should keep isToolAccessPolicySatisfied in line with the verdict', async () => {
    const service = await buildService([]);

    expect(
      await service.isToolAccessPolicySatisfied({
        accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
        authContext: MEMBER_AUTH_CONTEXT,
        featureFlagsMap: buildFeatureFlagsMap(),
      }),
    ).toBe(false);
    expect(
      await service.isToolAccessPolicySatisfied({
        accessPolicy: PAGE_LAYOUT_READ_ACCESS_POLICY,
        authContext: MEMBER_AUTH_CONTEXT,
        featureFlagsMap: buildFeatureFlagsMap(),
      }),
    ).toBe(true);
  });
});
