import { type AccessGroupSyncService } from 'src/engine/permissions/internal/access-group/services/access-group-sync.service';
import { RequestedAccessGroupSyncService } from 'src/engine/permissions/internal/access-group/services/requested-access-group-sync.service';
import { type DeferredWorkspaceOperationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-runner.service';

const WORKSPACE_ID = 'workspace-id';

type SyncRequest = {
  id: string;
  payload: { isRelatedRecordPathChanged: boolean };
};

const buildService = ({
  requests,
  syncAccessGroups,
}: {
  requests: SyncRequest[];
  syncAccessGroups: jest.Mock;
}) =>
  new RequestedAccessGroupSyncService(
    { syncAccessGroups } as unknown as AccessGroupSyncService,
    {
      findWaitingOperations: async () => [...requests],
      deleteWaitingOperations: async ({ ids }: { ids: string[] }) => {
        requests.splice(
          0,
          requests.length,
          ...requests.filter(({ id }) => !ids.includes(id)),
        );
      },
    } as unknown as DeferredWorkspaceOperationRunnerService,
  );

describe('RequestedAccessGroupSyncService', () => {
  it('should keep a request made while the sync runs', async () => {
    const requests: SyncRequest[] = [
      { id: 'before', payload: { isRelatedRecordPathChanged: false } },
    ];
    const syncAccessGroups = jest.fn(async () => {
      requests.push({
        id: 'during',
        payload: { isRelatedRecordPathChanged: false },
      });
    });

    await buildService({
      requests,
      syncAccessGroups,
    }).syncRequestedAccessGroups({ workspaceId: WORKSPACE_ID });

    expect(requests.map(({ id }) => id)).toEqual(['during']);
  });

  it('should keep the requests when the sync fails', async () => {
    const requests: SyncRequest[] = [
      { id: 'before', payload: { isRelatedRecordPathChanged: false } },
    ];

    await expect(
      buildService({
        requests,
        syncAccessGroups: jest.fn().mockRejectedValue(new Error('locked')),
      }).syncRequestedAccessGroups({ workspaceId: WORKSPACE_ID }),
    ).rejects.toThrow('locked');

    expect(requests.map(({ id }) => id)).toEqual(['before']);
  });

  it('should recompute related record paths when any covered request needs it', async () => {
    const syncAccessGroups = jest.fn();

    await buildService({
      requests: [
        { id: 'first', payload: { isRelatedRecordPathChanged: false } },
        { id: 'second', payload: { isRelatedRecordPathChanged: true } },
      ],
      syncAccessGroups,
    }).syncRequestedAccessGroups({ workspaceId: WORKSPACE_ID });

    expect(syncAccessGroups).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      isRelatedRecordPathChanged: true,
    });
  });
});
