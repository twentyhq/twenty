import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test, type TestingModule } from '@nestjs/testing';

import { CacheStorageNamespace } from 'src/engine/core-modules/cache-storage/types/cache-storage-namespace.enum';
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
  const runScript = jest.fn();
  const mdel = jest.fn();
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
          provide: CacheStorageNamespace.EngineWorkspace,
          useValue: { runScript, mdel },
        },
        { provide: WorkspaceCacheService, useValue: { flush, getOrRecompute } },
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
      events: records.map((properties, index) => ({
        recordId: `member-${index}`,
        properties,
      })),
    });

  const preference = {
    before: { colorScheme: 'Light' },
    after: { colorScheme: 'Dark' },
    updatedFields: ['colorScheme'],
  };

  it('only expires the changed member on a preference update', async () => {
    await emitBatch('updated', preference);
    await emitBatch('upserted', preference);

    expect(runScript).toHaveBeenCalledTimes(1);
    expect(runScript).toHaveBeenCalledWith(
      expect.objectContaining({
        keys: [
          'flatWorkspaceMemberMaps:workspace-id:hash',
          'workspaceMember:workspace-id:member-0',
        ],
      }),
    );
    expect(flush).not.toHaveBeenCalled();
    expect(scheduleSync).not.toHaveBeenCalled();
  });

  it('expires the batch before scheduling sync when a later member loses their RLS team', async () => {
    let finish!: () => void;
    runScript.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
    );
    const update = emitBatch('upserted', preference, {
      before: { teamId: 'team-id' },
      after: { teamId: null },
      updatedFields: ['team', 'teamId'],
    });

    expect(runScript).toHaveBeenCalledWith(
      expect.objectContaining({
        keys: [
          'flatWorkspaceMemberMaps:workspace-id:hash',
          'workspaceMember:workspace-id:member-0',
          'workspaceMember:workspace-id:member-1',
        ],
      }),
    );
    expect(scheduleSync).not.toHaveBeenCalled();
    finish();
    await update;
    expect(flush).not.toHaveBeenCalled();
    expect(scheduleSync).toHaveBeenCalledTimes(1);
  });

  it.each([
    { after: { id: 'new' } },
    { before: { userId: 'old' }, updatedFields: ['userId'] },
  ])(
    'refreshes identities when an upsert changes membership %j',
    async (change) => {
      await emitBatch('upserted', preference, change);
      expect(mdel).toHaveBeenCalledWith([
        'workspaceMember:workspace-id:member-0',
        'workspaceMember:workspace-id:member-1',
      ]);
      expect(flush).toHaveBeenCalledWith(WORKSPACE_ID, [
        'flatWorkspaceMemberMaps',
      ]);
      expect(scheduleSync).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['deleted', 'destroyed', 'restored'])(
    'invalidates and schedules access group sync when a member is %s',
    async (action) => {
      await emitBatch(action, { before: { id: 'member-id' } });

      expect(mdel).toHaveBeenCalledWith([
        'workspaceMember:workspace-id:member-0',
      ]);
      expect(flush).toHaveBeenCalledTimes(1);
      expect(scheduleSync).toHaveBeenCalledWith({ workspaceId: WORKSPACE_ID });
    },
  );
});
