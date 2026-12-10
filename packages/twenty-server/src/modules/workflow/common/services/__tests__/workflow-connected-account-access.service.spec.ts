import { type Repository } from 'typeorm';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkflowConnectedAccountAccessService } from 'src/modules/workflow/common/services/workflow-connected-account-access.service';

const APPLICATION_ID = 'application-id';
const CREATOR_USER_WORKSPACE_ID = 'creator-user-workspace-id';

const buildService = ({
  connectedAccounts,
  hasRunAsWorkspaceMemberFlag,
}: {
  connectedAccounts: Pick<
    ConnectedAccountEntity,
    'id' | 'applicationId' | 'scope' | 'userWorkspaceId'
  >[];
  hasRunAsWorkspaceMemberFlag: boolean;
}) => {
  const connectedAccountRepository = {
    find: jest.fn().mockResolvedValue(connectedAccounts),
  } as unknown as Repository<ConnectedAccountEntity>;
  const settingPermissionsService = {
    applicationHasPermissionFlag: jest
      .fn()
      .mockResolvedValue(hasRunAsWorkspaceMemberFlag),
  } as unknown as SettingPermissionsService;

  return new WorkflowConnectedAccountAccessService(
    connectedAccountRepository,
    settingPermissionsService,
  );
};

const areUsable = (
  service: WorkflowConnectedAccountAccessService,
  connectedAccountIds: string[],
) =>
  service.areConnectedAccountsUsable({
    workspaceId: 'workspace-id',
    connectedAccountIds,
    applicationId: APPLICATION_ID,
    workflowCreatedByUserWorkspaceId: CREATOR_USER_WORKSPACE_ID,
  });

describe('WorkflowConnectedAccountAccessService', () => {
  it('accepts a workspace account of the application', async () => {
    const service = buildService({
      connectedAccounts: [
        {
          id: 'account',
          applicationId: APPLICATION_ID,
          scope: 'WORKSPACE',
          userWorkspaceId: 'other-member',
        },
      ],
      hasRunAsWorkspaceMemberFlag: false,
    });

    expect(await areUsable(service, ['account'])).toBe(true);
  });

  it('accepts a personal account of the creator only with the flag', async () => {
    const connectedAccounts = [
      {
        id: 'account',
        applicationId: APPLICATION_ID,
        scope: 'USER' as const,
        userWorkspaceId: CREATOR_USER_WORKSPACE_ID,
      },
    ];

    expect(
      await areUsable(
        buildService({ connectedAccounts, hasRunAsWorkspaceMemberFlag: true }),
        ['account'],
      ),
    ).toBe(true);
    expect(
      await areUsable(
        buildService({ connectedAccounts, hasRunAsWorkspaceMemberFlag: false }),
        ['account'],
      ),
    ).toBe(false);
  });

  it.each([
    {
      title: 'another member personal account',
      connectedAccount: {
        id: 'account',
        applicationId: APPLICATION_ID,
        scope: 'USER' as const,
        userWorkspaceId: 'other-member',
      },
    },
    {
      title: 'an account of another application',
      connectedAccount: {
        id: 'account',
        applicationId: 'other-application',
        scope: 'WORKSPACE' as const,
        userWorkspaceId: 'other-member',
      },
    },
  ])('rejects $title', async ({ connectedAccount }) => {
    const service = buildService({
      connectedAccounts: [connectedAccount],
      hasRunAsWorkspaceMemberFlag: true,
    });

    expect(await areUsable(service, ['account'])).toBe(false);
  });

  it('rejects an unknown account', async () => {
    const service = buildService({
      connectedAccounts: [],
      hasRunAsWorkspaceMemberFlag: true,
    });

    expect(await areUsable(service, ['missing'])).toBe(false);
  });
});
