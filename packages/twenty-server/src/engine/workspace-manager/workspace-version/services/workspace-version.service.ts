import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { MoreThanOrEqual, QueryRunner, Repository } from 'typeorm';

import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { createUpgradableWorkspacesQueryBuilder } from 'src/engine/workspace-manager/workspace-version/utils/create-upgradable-workspaces-query-builder.util';

@Injectable()
export class WorkspaceVersionService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  async hasProvisionedWorkspaces(): Promise<boolean> {
    return createUpgradableWorkspacesQueryBuilder(
      this.workspaceRepository,
    ).getExists();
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

    const queryBuilder = createUpgradableWorkspacesQueryBuilder(repository)
      .select('workspace.id')
      .orderBy('workspace.id', 'ASC')
      .take(workspaceCountLimit);

    if (isDefined(startFromWorkspaceId)) {
      queryBuilder.andWhere({ id: MoreThanOrEqual(startFromWorkspaceId) });
    }

    const workspaces = await queryBuilder.getMany();

    return workspaces.map((workspace) => workspace.id);
  }
}
