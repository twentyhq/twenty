import { Logger } from '@nestjs/common';

import { type DataSource, type Repository } from 'typeorm';

import { type CommandShutdownService } from 'src/database/commands/command-runners/command-shutdown.service';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

describe('WorkspaceIteratorService', () => {
  const buildService = () => {
    const workspaceRepository = {
      find: jest.fn().mockResolvedValue([{ id: 'workspace-from-database' }]),
      findOne: jest.fn(({ where }: { where: { id: string } }) =>
        Promise.resolve({ id: where.id, databaseSchema: 'workspace_schema' }),
      ),
      exists: jest.fn().mockResolvedValue(true),
    };

    const service = new WorkspaceIteratorService(
      workspaceRepository as unknown as Repository<WorkspaceEntity>,
      {} as DataSource,
      {
        executeInWorkspaceContext: (callback: () => Promise<void>) =>
          callback(),
      } as unknown as WorkspaceOrmManager,
      {
        isShutdownRequested: () => false,
      } as unknown as CommandShutdownService,
      {
        evictWorkspaceFromLocalCache: jest.fn(),
      } as unknown as WorkspaceCacheService,
    );

    return { service, workspaceRepository };
  };

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('processes no workspace when given an empty list of workspace ids', async () => {
    const { service, workspaceRepository } = buildService();
    const callback = jest.fn();

    const report = await service.iterate({ workspaceIds: [], callback });

    expect(callback).not.toHaveBeenCalled();
    expect(workspaceRepository.find).not.toHaveBeenCalled();
    expect(report.success).toEqual([]);
  });

  it('processes every selected workspace when no workspace ids are given', async () => {
    const { service, workspaceRepository } = buildService();
    const callback = jest.fn();

    const report = await service.iterate({ callback });

    expect(workspaceRepository.find).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(
      expect.objectContaining({ workspaceId: 'workspace-from-database' }),
    );
    expect(report.success).toEqual([
      { workspaceId: 'workspace-from-database' },
    ]);
  });
});
