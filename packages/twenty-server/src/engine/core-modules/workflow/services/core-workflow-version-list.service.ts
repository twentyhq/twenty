import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { type CoreWorkflowVersionDTO } from 'src/engine/core-modules/workflow/dtos/core-workflow-version.dto';
import { WorkflowVersionEntity } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { CoreWorkflowAccessService } from 'src/engine/core-modules/workflow/services/core-workflow-access.service';
import { type CoreWorkflowReadCaller } from 'src/engine/core-modules/workflow/types/core-workflow-read-caller.type';
import { buildCoreWorkflowVersionLabel } from 'src/engine/core-modules/workflow/utils/build-core-workflow-version-label.util';
import { buildCoreWorkflowVersionSummaries } from 'src/engine/core-modules/workflow/utils/build-core-workflow-version-summaries.util';
import { isFlatWorkflowVisibleToCaller } from 'src/engine/core-modules/workflow/utils/is-flat-workflow-visible-to-caller.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUuidPropertyInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-uuid-property-in-flat-entity-maps.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class CoreWorkflowVersionListService {
  constructor(
    @InjectWorkspaceScopedRepository(WorkflowVersionEntity)
    private readonly coreWorkflowVersionRepository: WorkspaceScopedRepository<WorkflowVersionEntity>,
    @InjectWorkspaceScopedRepository(WorkflowEntity)
    private readonly coreWorkflowRepository: WorkspaceScopedRepository<WorkflowEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly coreWorkflowAccessService: CoreWorkflowAccessService,
  ) {}

  async findManyByWorkspaceWorkflowId({
    workspaceId,
    callerApplication,
    workspaceCustomApplicationId,
    workspaceWorkflowId,
  }: CoreWorkflowReadCaller & {
    workspaceId: string;
    workspaceWorkflowId: string;
  }): Promise<CoreWorkflowVersionDTO[]> {
    const { flatWorkflowMaps, coreWorkflowVersionsByCoreWorkflowId } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkflowMaps',
        'coreWorkflowVersionsByCoreWorkflowId',
      ]);

    const parentFlatWorkflow = findFlatEntityByUuidPropertyInFlatEntityMaps({
      flatEntityMaps: flatWorkflowMaps,
      propertyName: 'workspaceWorkflowId',
      uuid: workspaceWorkflowId,
    });

    if (
      !isDefined(parentFlatWorkflow) ||
      !isFlatWorkflowVisibleToCaller({
        flatWorkflow: parentFlatWorkflow,
        callerApplication,
        workspaceCustomApplicationId,
      })
    ) {
      return [];
    }

    return buildCoreWorkflowVersionSummaries({
      flatWorkflowVersionsInCreationOrder:
        coreWorkflowVersionsByCoreWorkflowId[parentFlatWorkflow.id]
          ?.flatWorkflowVersionsInCreationOrder ?? [],
      workspaceWorkflowId: parentFlatWorkflow.workspaceWorkflowId,
    });
  }

  async findManyByCoreWorkflowId({
    workspaceId,
    callerApplication,
    workspaceCustomApplicationId,
    coreWorkflowId,
  }: CoreWorkflowReadCaller & {
    workspaceId: string;
    coreWorkflowId: string;
  }): Promise<CoreWorkflowVersionDTO[]> {
    const { flatWorkflowMaps, coreWorkflowVersionsByCoreWorkflowId } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkflowMaps',
        'coreWorkflowVersionsByCoreWorkflowId',
      ]);

    const flatWorkflow = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: coreWorkflowId,
      flatEntityMaps: flatWorkflowMaps,
    });

    if (
      !isDefined(flatWorkflow) ||
      !canCallerReachApplication({
        callingApplication: callerApplication,
        applicationId: flatWorkflow.applicationId,
        operation: 'read',
        workspaceCustomApplicationId,
      })
    ) {
      return [];
    }

    await this.coreWorkflowAccessService.assertCoreWorkflowsAreAccessibleOrThrow(
      { workspaceId, coreWorkflowIds: [flatWorkflow.id] },
    );

    return buildCoreWorkflowVersionSummaries({
      flatWorkflowVersionsInCreationOrder:
        coreWorkflowVersionsByCoreWorkflowId[flatWorkflow.id]
          ?.flatWorkflowVersionsInCreationOrder ?? [],
      workspaceWorkflowId: flatWorkflow.workspaceWorkflowId,
    });
  }

  async findOneByCoreWorkflowVersionId({
    workspaceId,
    callerApplication,
    workspaceCustomApplicationId,
    coreWorkflowVersionId,
  }: CoreWorkflowReadCaller & {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }): Promise<CoreWorkflowVersionDTO | null> {
    // The editor applies write diffs onto this read, and the flat maps can trail a write by seconds on other instances
    const coreWorkflowVersion =
      await this.coreWorkflowVersionRepository.findOne(workspaceId, {
        where: { id: coreWorkflowVersionId },
      });

    const coreWorkflowId = coreWorkflowVersion?.coreWorkflowId;

    if (!isDefined(coreWorkflowVersion) || !isDefined(coreWorkflowId)) {
      return null;
    }

    const coreWorkflow = await this.coreWorkflowRepository.findOne(
      workspaceId,
      {
        where: { id: coreWorkflowId },
        select: {
          id: true,
          workspaceWorkflowId: true,
          applicationId: true,
          isPrivate: true,
          createdByUserWorkspaceId: true,
        },
      },
    );

    if (
      !isDefined(coreWorkflow) ||
      !canCallerReachApplication({
        callingApplication: callerApplication,
        applicationId: coreWorkflow.applicationId,
        operation: 'read',
        workspaceCustomApplicationId,
      })
    ) {
      return null;
    }

    this.coreWorkflowAccessService.assertLoadedCoreWorkflowsAreVisibleOrThrow({
      coreWorkflows: [coreWorkflow],
    });

    const coreWorkflowVersionsInCreationOrder =
      await this.coreWorkflowVersionRepository.find(workspaceId, {
        where: { coreWorkflowId },
        order: { createdAt: 'ASC', id: 'ASC' },
        select: { id: true },
      });

    const versionRank =
      coreWorkflowVersionsInCreationOrder.findIndex(
        ({ id }) => id === coreWorkflowVersion.id,
      ) + 1;

    return {
      id: coreWorkflowVersion.id,
      coreWorkflowId,
      label: buildCoreWorkflowVersionLabel(versionRank),
      status: coreWorkflowVersion.status,
      workspaceWorkflowId: coreWorkflow.workspaceWorkflowId,
      trigger: coreWorkflowVersion.triggers?.[0] ?? null,
      steps: coreWorkflowVersion.steps ?? null,
      createdAt: coreWorkflowVersion.createdAt.toISOString(),
      updatedAt: coreWorkflowVersion.updatedAt.toISOString(),
    };
  }
}
