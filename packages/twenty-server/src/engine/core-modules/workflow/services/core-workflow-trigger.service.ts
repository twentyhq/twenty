import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import {
  WorkflowVersionEntity,
  WorkflowVersionStatus,
} from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import {
  CoreWorkflowMetadataException,
  CoreWorkflowMetadataExceptionCode,
} from 'src/engine/core-modules/workflow/exceptions/core-workflow-metadata.exception';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUuidPropertyInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-uuid-property-in-flat-entity-maps.util';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';

@Injectable()
export class CoreWorkflowTriggerService {
  constructor(
    @InjectWorkspaceScopedRepository(WorkflowVersionEntity)
    private readonly coreWorkflowVersionRepository: WorkspaceScopedRepository<WorkflowVersionEntity>,
    @InjectWorkspaceScopedRepository(WorkflowEntity)
    private readonly coreWorkflowRepository: WorkspaceScopedRepository<WorkflowEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  // The versions the automated trigger maps are built from, in every workspace
  async findWorkspaceIdsHavingActiveCronTrigger(): Promise<string[]> {
    const workspaces = await this.coreWorkflowVersionRepository
      .createQueryBuilder('workflowVersion')
      .select('DISTINCT "workflowVersion"."workspaceId"', 'id')
      .where('"workflowVersion".status = :status', {
        status: WorkflowVersionStatus.ACTIVE,
      })
      .andWhere('"workflowVersion"."coreWorkflowId" IS NOT NULL')
      .andWhere(`"workflowVersion".triggers -> 0 ->> 'type' = :triggerType`, {
        triggerType: WorkflowTriggerType.CRON,
      })
      .getRawMany<{ id: string }>();

    return workspaces.map(({ id }) => id);
  }

  async findCoreVersionById(
    workspaceId: string,
    coreWorkflowVersionId: string,
  ): Promise<WorkflowVersionEntity | null> {
    return this.coreWorkflowVersionRepository.findOne(workspaceId, {
      where: { id: coreWorkflowVersionId },
    });
  }

  async findCoreWorkflowById({
    workspaceId,
    coreWorkflowId,
  }: {
    workspaceId: string;
    coreWorkflowId: string;
  }): Promise<WorkflowEntity | null> {
    return this.coreWorkflowRepository.findOne(workspaceId, {
      where: { id: coreWorkflowId },
    });
  }

  async findCoreWorkflowByIdOrWorkspaceWorkflowId({
    workspaceId,
    workflowId,
  }: {
    workspaceId: string;
    workflowId: string;
  }): Promise<FlatWorkflow | null> {
    const { flatWorkflowMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkflowMaps',
      ]);

    const flatWorkflowById = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: workflowId,
      flatEntityMaps: flatWorkflowMaps,
    });

    const flatWorkflowByWorkspaceWorkflowId =
      findFlatEntityByUuidPropertyInFlatEntityMaps({
        flatEntityMaps: flatWorkflowMaps,
        propertyName: 'workspaceWorkflowId',
        uuid: workflowId,
      });

    if (
      isDefined(flatWorkflowById) &&
      isDefined(flatWorkflowByWorkspaceWorkflowId) &&
      flatWorkflowById.id !== flatWorkflowByWorkspaceWorkflowId.id
    ) {
      throw new CoreWorkflowMetadataException(
        `Ambiguous core workflow mapping for ${workflowId} in workspace ${workspaceId}`,
        CoreWorkflowMetadataExceptionCode.AMBIGUOUS_WORKFLOW_IDENTIFIER,
      );
    }

    return flatWorkflowById ?? flatWorkflowByWorkspaceWorkflowId ?? null;
  }

  async invalidateAutomatedTriggerMaps(workspaceId: string): Promise<void> {
    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'workflowAutomatedTriggerMaps',
    ]);
  }
}
