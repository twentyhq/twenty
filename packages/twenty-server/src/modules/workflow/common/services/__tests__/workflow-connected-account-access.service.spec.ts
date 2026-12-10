import { PermissionFlagType } from 'twenty-shared/constants';
import { type Repository } from 'typeorm';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkflowConnectedAccountAccessService } from 'src/modules/workflow/common/services/workflow-connected-account-access.service';

const APPLICATION_ID = 'application-id';
const CREATOR_USER_WORKSPACE_ID = 'creator-user-workspace-id';
const ACCOUNT_ID = '20202020-0000-4000-8000-000000000001';

const applicationHasPermissionFlag = jest.fn();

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
  applicationHasPermissionFlag.mockResolvedValue(hasRunAsWorkspaceMemberFlag);
  const settingPermissionsService = {
    applicationHasPermissionFlag,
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
  beforeEach(() => {
    applicationHasPermissionFlag.mockReset();
  });

  it('accepts a workspace account of the application', async () => {
    const service = buildService({
      connectedAccounts: [
        {
          id: ACCOUNT_ID,
          applicationId: APPLICATION_ID,
          scope: 'WORKSPACE',
          userWorkspaceId: 'other-member',
        },
      ],
      hasRunAsWorkspaceMemberFlag: false,
    });

    expect(await areUsable(service, [ACCOUNT_ID])).toBe(true);
    expect(applicationHasPermissionFlag).not.toHaveBeenCalled();
  });

  it('accepts a personal account of the creator only with the flag', async () => {
    const connectedAccounts = [
      {
        id: ACCOUNT_ID,
        applicationId: APPLICATION_ID,
        scope: 'USER' as const,
        userWorkspaceId: CREATOR_USER_WORKSPACE_ID,
      },
    ];

    expect(
      await areUsable(
        buildService({ connectedAccounts, hasRunAsWorkspaceMemberFlag: true }),
        [ACCOUNT_ID],
      ),
    ).toBe(true);
    expect(applicationHasPermissionFlag).toHaveBeenCalledTimes(1);
    expect(applicationHasPermissionFlag).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      applicationId: APPLICATION_ID,
      permissionFlag: PermissionFlagType.RUN_AS_WORKSPACE_MEMBER,
    });
    expect(
      await areUsable(
        buildService({ connectedAccounts, hasRunAsWorkspaceMemberFlag: false }),
        [ACCOUNT_ID],
      ),
    ).toBe(false);
  });

  it.each([
    {
      title: 'another member personal account',
      connectedAccount: {
        id: ACCOUNT_ID,
        applicationId: APPLICATION_ID,
        scope: 'USER' as const,
        userWorkspaceId: 'other-member',
      },
    },
    {
      title: 'an account of another application',
      connectedAccount: {
        id: ACCOUNT_ID,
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

    expect(await areUsable(service, [ACCOUNT_ID])).toBe(false);
  });

  it('rejects a value that is not an id without querying', async () => {
    const service = buildService({
      connectedAccounts: [],
      hasRunAsWorkspaceMemberFlag: true,
    });

    expect(await areUsable(service, ['not-an-id'])).toBe(false);
  });

  it('rejects an unknown account', async () => {
    const service = buildService({
      connectedAccounts: [],
      hasRunAsWorkspaceMemberFlag: true,
    });

    expect(
      await areUsable(service, ['20202020-0000-4000-8000-000000000002']),
    ).toBe(false);
  });
});
