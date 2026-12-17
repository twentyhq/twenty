import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test, type TestingModule } from '@nestjs/testing';

import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { GlobalWorkspaceMemberListener } from 'src/engine/core-modules/user/services/global-workspace-member.listener';
import { AccessGroupSyncListener } from 'src/engine/permissions/internal/access-group/listeners/access-group-sync.listener';
import { AccessGroupSyncSchedulerService } from 'src/engine/permissions/internal/access-group/services/access-group-sync-scheduler.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

jest.mock(
  'src/engine/core-modules/user-workspace/user-workspace.service',
  () => ({
    UserWorkspaceService: class {},
  }),
);

jest.mock(
  'src/engine/workspace-cache/services/workspace-cache.service',
  () => ({
    WorkspaceCacheService: class {},
  }),
);

const WORKSPACE_ID = 'workspace-id';
const TEAM_PERMISSIONS = {
  rolesPermissions: {
    role: {
      objects: {
        company: {
          rowLevelRecordsPermissions: [
            { predicates: [{ workspaceMemberFieldMetadataId: 'team' }] },
          ],
        },
      },
    },
  },
  flatFieldMetadataMaps: {
    universalIdentifierById: { team: 'team' },
    byUniversalIdentifier: { team: { name: 'team' } },
  },
};

describe('Workspace member cache invalidation', () => {
  let module: TestingModule;
  let eventEmitter: EventEmitter2;
  const flush = jest.fn();
  const invalidateAndRecompute = jest.fn();
  const scheduleSync = jest.fn();
  const getOrRecompute = jest.fn().mockResolvedValue(TEAM_PERMISSIONS);

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [EventEmitterModule.forRoot({ wildcard: true })],
      providers: [
        GlobalWorkspaceMemberListener,
        AccessGroupSyncListener,
        { provide: UserWorkspaceService, useValue: {} },
        {
          provide: WorkspaceCacheService,
          useValue: {
            flush,
            invalidateAndRecompute,
            getOrRecompute,
          },
        },
        {
          provide: AccessGroupSyncSchedulerService,
          useValue: { scheduleSync },
        },
      ],
    }).compile();

    await module.init();
    eventEmitter = module.get(EventEmitter2);
  });

  afterEach(async () => {
    await module.close();
  });

  const emitBatch = (action: string, ...records: object[]) =>
    eventEmitter.emitAsync(`workspaceMember.${action}`, {
      workspaceId: WORKSPACE_ID,
      objectMetadata: { id: 'workspace-member-object-id' },
      events: records.map((properties) => ({ properties })),
    });

  it('schedules one sync when a later member in an upsert batch loses their RLS team', async () => {
    await emitBatch(
      'upserted',
      {
        before: { colorScheme: 'Light' },
        after: { colorScheme: 'Dark' },
        updatedFields: ['colorScheme'],
      },
      {
        before: { teamId: 'team-id' },
        after: { teamId: null },
        updatedFields: ['team', 'teamId'],
      },
    );

    expect(flush).toHaveBeenCalledTimes(1);
    expect(scheduleSync).toHaveBeenCalledTimes(1);
    expect(scheduleSync).toHaveBeenCalledWith({ workspaceId: WORKSPACE_ID });
    expect(invalidateAndRecompute).not.toHaveBeenCalled();
  });

  it('invalidates once without reloading members when preferences change', async () => {
    const properties = {
      before: { colorScheme: 'Light' },
      after: { colorScheme: 'Dark' },
      updatedFields: ['colorScheme'],
    };

    await emitBatch('updated', properties);
    await emitBatch('upserted', properties);

    expect(flush).toHaveBeenCalledTimes(1);
    expect(flush).toHaveBeenCalledWith(WORKSPACE_ID, [
      'flatWorkspaceMemberMaps',
    ]);
    expect(invalidateAndRecompute).not.toHaveBeenCalled();
    expect(scheduleSync).not.toHaveBeenCalled();
  });

  it('invalidates timestamp-only changes without reading access rules', async () => {
    await emitBatch('upserted', {
      before: { updatedAt: '2026-01-01' },
      after: { updatedAt: '2026-01-02' },
      updatedFields: [],
    });

    expect(flush).toHaveBeenCalledTimes(1);
    expect(getOrRecompute).not.toHaveBeenCalled();
    expect(scheduleSync).not.toHaveBeenCalled();
  });

  it('waits for invalidation before scheduling access group sync on creation', async () => {
    const properties = { after: { id: 'member-id' }, updatedFields: ['id'] };
    let finishFlush: () => void;
    const pendingFlush = new Promise<void>((resolve) => {
      finishFlush = resolve;
    });

    flush.mockReturnValueOnce(pendingFlush);

    const created = emitBatch('created', properties);
    const upserted = emitBatch('upserted', properties);

    expect(flush).toHaveBeenCalledTimes(1);
    expect(scheduleSync).not.toHaveBeenCalled();
    finishFlush!();
    await Promise.all([created, upserted]);

    expect(scheduleSync).toHaveBeenCalledTimes(1);
    expect(scheduleSync).toHaveBeenCalledWith({ workspaceId: WORKSPACE_ID });
    expect(invalidateAndRecompute).not.toHaveBeenCalled();
  });

  it.each(['deleted', 'destroyed', 'restored'])(
    'invalidates and schedules access group sync when a member is %s',
    async (action) => {
      await emitBatch(action, { before: { id: 'member-id' } });

      expect(flush).toHaveBeenCalledTimes(1);
      expect(scheduleSync).toHaveBeenCalledWith({ workspaceId: WORKSPACE_ID });
    },
  );
});
