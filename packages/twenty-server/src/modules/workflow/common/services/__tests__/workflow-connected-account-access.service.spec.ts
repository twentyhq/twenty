import { type Repository } from 'typeorm';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkflowConnectedAccountAccessService } from 'src/modules/workflow/common/services/workflow-connected-account-access.service';

const APPLICATION_ID = 'application-id';
const CREATOR_USER_WORKSPACE_ID = 'creator-user-workspace-id';

const buildService = ({
  connectedAccounts,
}: {
  connectedAccounts: Pick<
    ConnectedAccountEntity,
    'id' | 'applicationId' | 'scope' | 'userWorkspaceId'
  >[];
}) => {
  const connectedAccountRepository = {
    find: jest.fn().mockResolvedValue(connectedAccounts),
  } as unknown as Repository<ConnectedAccountEntity>;

  return new WorkflowConnectedAccountAccessService(connectedAccountRepository);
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
    });

    expect(await areUsable(service, ['account'])).toBe(true);
  });

  it('accepts a personal account of the creator', async () => {
    const service = buildService({
      connectedAccounts: [
        {
          id: 'account',
          applicationId: APPLICATION_ID,
          scope: 'USER',
          userWorkspaceId: CREATOR_USER_WORKSPACE_ID,
        },
      ],
    });

    expect(await areUsable(service, ['account'])).toBe(true);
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
    });

    expect(await areUsable(service, ['account'])).toBe(false);
  });

  it('rejects an unknown account', async () => {
    const service = buildService({
      connectedAccounts: [],
    });

    expect(await areUsable(service, ['missing'])).toBe(false);
  });
});
