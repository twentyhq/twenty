import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { MoreThanOrEqual, QueryRunner, Repository } from 'typeorm';

import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { buildUpgradableWorkspacesWhere } from 'src/engine/workspace-manager/workspace-version/utils/build-upgradable-workspaces-where.util';

@Injectable()
export class WorkspaceVersionService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  async hasProvisionedWorkspaces(): Promise<boolean> {
    return this.workspaceRepository.exists({
      where: buildUpgradableWorkspacesWhere(),
    });
  }

  async getProvisionedWorkspaceIds({
    startFromWorkspaceId,
    workspaceCountLimit,
    queryRunner,
  }: {
    startFromWorkspaceId?: string;
    workspaceCountLimit?: number;
    queryRunner?: QueryRunner;
  } = {}): Promise<string[]> {
    const repository = queryRunner
      ? queryRunner.manager.getRepository(WorkspaceEntity)
      : this.workspaceRepository;

    const workspaces = await repository.find({
      select: ['id'],
      where: buildUpgradableWorkspacesWhere(
        startFromWorkspaceId
          ? MoreThanOrEqual(startFromWorkspaceId)
          : undefined,
      ),
      order: { id: 'ASC' },
      take: workspaceCountLimit,
    });

    return workspaces.map((workspace) => workspace.id);
  }
}
