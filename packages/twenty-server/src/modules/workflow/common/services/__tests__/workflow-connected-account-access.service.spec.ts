import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { PermissionFlagType } from 'twenty-shared/constants';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkflowConnectedAccountAccessService } from 'src/modules/workflow/common/services/workflow-connected-account-access.service';

const APPLICATION_ID = 'application-id';
const CREATOR_USER_WORKSPACE_ID = 'creator-user-workspace-id';
const ACCOUNT_ID = '20202020-0000-4000-8000-000000000001';
const MISSING_ACCOUNT_ID = '20202020-0000-4000-8000-000000000002';

type ConnectedAccountRow = Pick<
  ConnectedAccountEntity,
  'id' | 'applicationId' | 'scope' | 'userWorkspaceId'
>;

const applicationHasPermissionFlag = jest.fn();

const buildService = async ({
  connectedAccounts,
  hasRunAsWorkspaceMemberFlag = true,
}: {
  connectedAccounts: ConnectedAccountRow[];
  hasRunAsWorkspaceMemberFlag?: boolean;
}) => {
  applicationHasPermissionFlag.mockResolvedValue(hasRunAsWorkspaceMemberFlag);

  const moduleRef = await Test.createTestingModule({
    providers: [
      WorkflowConnectedAccountAccessService,
      {
        provide: getRepositoryToken(ConnectedAccountEntity),
        useValue: { find: jest.fn().mockResolvedValue(connectedAccounts) },
      },
      {
        provide: SettingPermissionsService,
        useValue: { applicationHasPermissionFlag },
      },
    ],
  }).compile();

  return moduleRef.get(WorkflowConnectedAccountAccessService);
};

const areUsable = ({
  service,
  connectedAccountIds,
}: {
  service: WorkflowConnectedAccountAccessService;
  connectedAccountIds: string[];
}) =>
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

  it('does not look up the flag for a workspace account', async () => {
    const service = await buildService({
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

    expect(
      await areUsable({ service, connectedAccountIds: [ACCOUNT_ID] }),
    ).toBe(true);
    expect(applicationHasPermissionFlag).not.toHaveBeenCalled();
  });

  it('needs the flag for a personal account of the creator', async () => {
    const personalAccount: ConnectedAccountRow = {
      id: ACCOUNT_ID,
      applicationId: APPLICATION_ID,
      scope: 'USER',
      userWorkspaceId: CREATOR_USER_WORKSPACE_ID,
    };

    expect(
      await areUsable({
        service: await buildService({
          connectedAccounts: [personalAccount],
          hasRunAsWorkspaceMemberFlag: false,
        }),
        connectedAccountIds: [ACCOUNT_ID],
      }),
    ).toBe(false);
    expect(applicationHasPermissionFlag).toHaveBeenCalledTimes(1);
    expect(applicationHasPermissionFlag).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      applicationId: APPLICATION_ID,
      permissionFlag: PermissionFlagType.RUN_AS_WORKSPACE_MEMBER,
    });
  });

  it.each([
    {
      title: 'a workspace account of the application',
      connectedAccount: {
        id: ACCOUNT_ID,
        applicationId: APPLICATION_ID,
        scope: 'WORKSPACE' as const,
        userWorkspaceId: 'other-member',
      },
    },
    {
      title: 'a personal account of the creator',
      connectedAccount: {
        id: ACCOUNT_ID,
        applicationId: APPLICATION_ID,
        scope: 'USER' as const,
        userWorkspaceId: CREATOR_USER_WORKSPACE_ID,
      },
    },
  ])('accepts $title', async ({ connectedAccount }) => {
    const service = await buildService({
      connectedAccounts: [connectedAccount],
    });

    expect(
      await areUsable({ service, connectedAccountIds: [ACCOUNT_ID] }),
    ).toBe(true);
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
    const service = await buildService({
      connectedAccounts: [connectedAccount],
    });

    expect(
      await areUsable({ service, connectedAccountIds: [ACCOUNT_ID] }),
    ).toBe(false);
  });

  it('rejects a value that is not an id', async () => {
    const service = await buildService({ connectedAccounts: [] });

    expect(
      await areUsable({ service, connectedAccountIds: ['not-an-id'] }),
    ).toBe(false);
  });

  it('rejects an unknown account', async () => {
    const service = await buildService({ connectedAccounts: [] });

    expect(
      await areUsable({ service, connectedAccountIds: [MISSING_ACCOUNT_ID] }),
    ).toBe(false);
  });
});
