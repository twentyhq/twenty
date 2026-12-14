import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import {
  PROVISIONED_WORKSPACE_ACTIVATION_STATUSES,
  WorkspaceActivationStatus,
} from 'twenty-shared/workspace';
import { QueryRunner, Repository } from 'typeorm';

import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

@Injectable()
export class WorkspaceVersionService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly workspaceRepository: Repository<WorkspaceEntity>,
  ) {}

  async hasProvisionedWorkspaces(): Promise<boolean> {
    return this.buildProvisionedWorkspaceQuery(
      this.workspaceRepository,
    ).getExists();
  }

  // pre-created workspaces come first so the pool is upgraded before it is claimed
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

    const queryBuilder = this.buildProvisionedWorkspaceQuery(repository).select(
      'workspace.id',
      'id',
    );

    // batches resume from an id, so only a full run can put the pool first
    if (!isDefined(startFromWorkspaceId) && !isDefined(workspaceCountLimit)) {
      queryBuilder
        .addSelect(
          `workspace."activationStatus"::text IN (:...userFacingStatuses)`,
          'isUserFacing',
        )
        .setParameter(
          'userFacingStatuses',
          PROVISIONED_WORKSPACE_ACTIVATION_STATUSES,
        )
        .orderBy('"isUserFacing"', 'ASC');
    }

    queryBuilder.addOrderBy('workspace.id', 'ASC');

    if (isDefined(startFromWorkspaceId)) {
      queryBuilder.andWhere('workspace.id >= :startFromWorkspaceId', {
        startFromWorkspaceId,
      });
    }

    if (isDefined(workspaceCountLimit)) {
      queryBuilder.limit(workspaceCountLimit);
    }

    const workspaces = await queryBuilder.getRawMany<{ id: string }>();

    return workspaces.map((workspace) => workspace.id);
  }

  private buildProvisionedWorkspaceQuery(
    repository: Repository<WorkspaceEntity>,
  ) {
    // ::text keeps the query valid on databases whose enum predates a status
    return repository
      .createQueryBuilder('workspace')
      .where(
        `workspace."activationStatus"::text IN (:...provisionedStatuses)`,
        {
          provisionedStatuses: [
            ...PROVISIONED_WORKSPACE_ACTIVATION_STATUSES,
            WorkspaceActivationStatus.PRE_CREATED,
            WorkspaceActivationStatus.CLAIMED,
          ],
        },
      );
  }
}
