import { upsertContainsRlsPredicate } from 'test/integration/graphql/utils/upsert-contains-rls-predicate.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { findRoleAccessGroupCompactIds } from 'test/integration/permissions/utils/find-role-access-group-compact-ids.util';
import { restoreWorkspaceAccessGroups } from 'test/integration/permissions/utils/restore-workspace-access-groups.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { type AccessGroupSyncSchedulerService } from 'src/engine/permissions/internal/access-group/services/access-group-sync-scheduler.service';
import { type AccessGroupSyncService } from 'src/engine/permissions/internal/access-group/services/access-group-sync.service';
import { type RequestedAccessGroupSyncService } from 'src/engine/permissions/internal/access-group/services/requested-access-group-sync.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { type DeferredWorkspaceOperationRecoveryService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/deferred-workspace-operation-recovery.service';

const countSyncRequests = async (): Promise<number> => {
  const [{ count }] = await global.testDataSource.query(
    `SELECT COUNT(*) AS "count" FROM core."deferredWorkspaceOperation"
     WHERE "workspaceId" = $1 AND "name" = 'sync_accessGroups'`,
    [SEED_APPLE_WORKSPACE_ID],
  );

  return Number(count);
};

describe('access group sync recovery (integration)', () => {
  let roleId: string;
  let personObjectMetadataId: string;

  const findPersonCompactIds = () =>
    findRoleAccessGroupCompactIds({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      roleId,
      objectMetadataId: personObjectMetadataId,
    });

  const upsertPersonRule = async (value: string) => {
    await upsertContainsRlsPredicate({
      roleId,
      objectNameSingular: 'person',
      fieldName: 'jobTitle',
      value,
      ruleGrants: { canReadRecords: true },
    });
    await waitForAllJobsToFinish();
  };

  beforeAll(async () => {
    const [{ id }] = await global.testDataSource.query(
      `SELECT "id" FROM core."objectMetadata" WHERE "workspaceId" = $1 AND "nameSingular" = 'person'`,
      [SEED_APPLE_WORKSPACE_ID],
    );

    personObjectMetadataId = id;

    const { data } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Access group sync recovery',
        description: 'Access group sync recovery',
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: true,
        canSoftDeleteAllObjectRecords: true,
        canDestroyAllObjectRecords: true,
      },
    });

    roleId = data.createOneRole.id;
    await waitForAllJobsToFinish();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await deleteOneRole({ expectToFail: false, input: { idToDelete: roleId } });
    await waitForAllJobsToFinish();
    await restoreWorkspaceAccessGroups({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      recomputedObjectNamesSingular: ['person'],
    });
  });

  it('should create the groups of a rule whose sync job was lost', async () => {
    const addJob = jest
      .spyOn(
        global.app.get<MessageQueueService>(
          getQueueToken(MessageQueue.accessGroupQueue),
          { strict: false },
        ),
        'add',
      )
      .mockResolvedValue(undefined);

    await upsertPersonRule('Lost sync job');

    expect(addJob).toHaveBeenCalled();
    expect(await findPersonCompactIds()).toEqual([]);
    expect(await countSyncRequests()).toBeGreaterThan(0);

    await getAppProviderByClassName<DeferredWorkspaceOperationRecoveryService>(
      'DeferredWorkspaceOperationRecoveryService',
    ).enqueueWorkspacesWithPendingOperations();
    await waitForAllJobsToFinish();

    expect(await findPersonCompactIds()).toHaveLength(1);
    expect(await countSyncRequests()).toBe(0);
  });

  it('should leave no request behind once the queued job ran', async () => {
    await upsertPersonRule('Kept sync job');

    expect(await findPersonCompactIds()).toHaveLength(1);
    expect(await countSyncRequests()).toBe(0);
  });

  it('should keep a request made while a sync runs', async () => {
    jest
      .spyOn(
        global.app.get<MessageQueueService>(
          getQueueToken(MessageQueue.accessGroupQueue),
          { strict: false },
        ),
        'add',
      )
      .mockResolvedValue(undefined);

    const scheduler =
      getAppProviderByClassName<AccessGroupSyncSchedulerService>(
        'AccessGroupSyncSchedulerService',
      );
    const syncAccessGroups = jest
      .spyOn(
        getAppProviderByClassName<AccessGroupSyncService>(
          'AccessGroupSyncService',
        ),
        'syncAccessGroups',
      )
      .mockImplementationOnce(() =>
        scheduler.scheduleSync({ workspaceId: SEED_APPLE_WORKSPACE_ID }),
      );

    await scheduler.scheduleSync({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      isRelatedRecordPathChanged: true,
    });
    await getAppProviderByClassName<RequestedAccessGroupSyncService>(
      'RequestedAccessGroupSyncService',
    ).syncRequestedAccessGroups({ workspaceId: SEED_APPLE_WORKSPACE_ID });

    expect(syncAccessGroups).toHaveBeenCalledTimes(1);
    expect(syncAccessGroups).toHaveBeenCalledWith({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      isRelatedRecordPathChanged: true,
    });
    expect(await countSyncRequests()).toBe(1);

    await getAppProviderByClassName<DeferredWorkspaceOperationRecoveryService>(
      'DeferredWorkspaceOperationRecoveryService',
    ).enqueueWorkspacesWithPendingOperations();
    await waitForAllJobsToFinish();

    expect(await countSyncRequests()).toBe(0);
  });
});
