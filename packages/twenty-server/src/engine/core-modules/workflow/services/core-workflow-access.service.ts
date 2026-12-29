import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isApplicationInCallingApplicationScope } from 'src/engine/core-modules/application/utils/is-application-in-calling-application-scope.util';
import { getCallingApplicationScope } from 'src/engine/core-modules/application/utils/get-calling-application-scope.util';
import { WorkflowVersionEntity } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { type CoreWorkflowPermissionFlag } from 'src/engine/core-modules/workflow/types/core-workflow-permission-flag.type';
import { type CoreWorkflowReadCaller } from 'src/engine/core-modules/workflow/types/core-workflow-read-caller.type';
import { buildCoreWorkflowNotPermittedException } from 'src/engine/core-modules/workflow/utils/build-core-workflow-not-permitted-exception.util';
import { buildCoreWorkflowNotFoundException } from 'src/engine/core-modules/workflow/utils/build-core-workflow-not-found-exception.util';
import { findManyFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-many-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import {
  WorkflowQueryValidationException,
  WorkflowQueryValidationExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-query-validation.exception';

// Versions carry the whole definition, so they answer to the workflow's rule; both asserts live here so a private
// workflow has one deny to audit.
@Injectable()
export class CoreWorkflowAccessService {
  constructor(
    private readonly applicationService: ApplicationService,
    @InjectWorkspaceScopedRepository(WorkflowEntity)
    private readonly coreWorkflowRepository: WorkspaceScopedRepository<WorkflowEntity>,
    @InjectWorkspaceScopedRepository(WorkflowVersionEntity)
    private readonly coreWorkflowVersionRepository: WorkspaceScopedRepository<WorkflowVersionEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly itemAccessService: ItemAccessService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async filterFlatWorkflowsVisibleToCaller({
    workspaceId,
    flatWorkflows,
    callerApplication,
    workspaceCustomApplicationId,
  }: CoreWorkflowReadCaller & {
    workspaceId: string;
    flatWorkflows: FlatWorkflow[];
  }): Promise<FlatWorkflow[]> {
    const isReadableByCaller =
      await this.itemAccessService.buildIsPermittedToCaller({
        workspaceId,
        metadataName: 'workflow',
        permissionFlag: ItemPermissionFlag.WORKFLOW_READ,
      });

    return flatWorkflows.filter(
      (flatWorkflow) =>
        isReadableByCaller(flatWorkflow) &&
        isApplicationInCallingApplicationScope({
          callingApplication: callerApplication,
          applicationId: flatWorkflow.applicationId,
          operation: 'read',
          workspaceCustomApplicationId,
        }),
    );
  }

  async isFlatWorkflowVisibleToCaller({
    workspaceId,
    flatWorkflow,
    callerApplication,
    workspaceCustomApplicationId,
  }: CoreWorkflowReadCaller & {
    workspaceId: string;
    flatWorkflow: FlatWorkflow;
  }): Promise<boolean> {
    const flatWorkflowsVisibleToCaller =
      await this.filterFlatWorkflowsVisibleToCaller({
        workspaceId,
        flatWorkflows: [flatWorkflow],
        callerApplication,
        workspaceCustomApplicationId,
      });

    return flatWorkflowsVisibleToCaller.length > 0;
  }

  async assertCoreWorkflowsAreEditableOrThrow({
    workspaceId,
    coreWorkflowIds,
  }: {
    workspaceId: string;
    coreWorkflowIds: string[];
  }): Promise<void> {
    if (coreWorkflowIds.length === 0) {
      return;
    }

    await this.assertLoadedCoreWorkflowsAreEditableOrThrow({
      workspaceId,
      coreWorkflows: await this.findFlatWorkflows({
        workspaceId,
        coreWorkflowIds,
      }),
    });
  }

  async assertCoreWorkflowsAreDeletableOrThrow({
    workspaceId,
    coreWorkflowIds,
  }: {
    workspaceId: string;
    coreWorkflowIds: string[];
  }): Promise<void> {
    const coreWorkflows = await this.findFlatWorkflows({
      workspaceId,
      coreWorkflowIds,
    });

    await this.assertLoadedCoreWorkflowsArePermittedOrThrow({
      workspaceId,
      coreWorkflows,
      permissionFlag: ItemPermissionFlag.WORKFLOW_DELETE,
    });

    await this.assertLoadedCoreWorkflowsAreNotManagedByApplicationOrThrow({
      workspaceId,
      coreWorkflows,
    });
  }

  async findEditableCoreWorkflowOrThrow({
    workspaceId,
    coreWorkflowId,
  }: {
    workspaceId: string;
    coreWorkflowId: string;
  }): Promise<WorkflowEntity> {
    const coreWorkflow = await this.coreWorkflowRepository.findOne(
      workspaceId,
      { where: { id: coreWorkflowId } },
    );

    if (!isDefined(coreWorkflow)) {
      throw buildCoreWorkflowNotFoundException(coreWorkflowId);
    }

    await this.assertLoadedCoreWorkflowsAreEditableOrThrow({
      workspaceId,
      coreWorkflows: [coreWorkflow],
    });

    return coreWorkflow;
  }

  async findReadableCoreWorkflowVersion({
    workspaceId,
    coreWorkflowVersionId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }): Promise<{
    coreWorkflowVersion: WorkflowVersionEntity;
    coreWorkflow: WorkflowEntity | null;
  } | null> {
    const loaded = await this.findCoreWorkflowVersionWithWorkflow({
      workspaceId,
      coreWorkflowVersionId,
    });

    if (!isDefined(loaded)) {
      return null;
    }

    if (isDefined(loaded.coreWorkflow)) {
      await this.assertLoadedCoreWorkflowsAreReadableOrThrow({
        workspaceId,
        coreWorkflows: [loaded.coreWorkflow],
      });
    }

    return loaded;
  }

  async findEditableCoreWorkflowVersionOrThrow({
    workspaceId,
    coreWorkflowVersionId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }): Promise<{
    coreWorkflowVersion: WorkflowVersionEntity;
    coreWorkflow: WorkflowEntity | null;
  }> {
    const loaded = await this.findCoreWorkflowVersionWithWorkflow({
      workspaceId,
      coreWorkflowVersionId,
    });

    if (!isDefined(loaded)) {
      throw new WorkflowQueryValidationException(
        `Core workflow version '${coreWorkflowVersionId}' not found`,
        WorkflowQueryValidationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`Workflow version not found`,
        },
      );
    }

    if (isDefined(loaded.coreWorkflow)) {
      await this.assertLoadedCoreWorkflowsAreEditableOrThrow({
        workspaceId,
        coreWorkflows: [loaded.coreWorkflow],
      });
    }

    return loaded;
  }

  async assertCoreWorkflowVersionsAreStartableByApplicationOrThrow({
    workspaceId,
    workspaceCustomApplicationId,
    callerApplication,
    coreWorkflowVersionIds,
  }: {
    workspaceId: string;
    workspaceCustomApplicationId: string;
    callerApplication: FlatApplication | undefined;
    coreWorkflowVersionIds: string[];
  }): Promise<void> {
    const callingApplicationScope = getCallingApplicationScope({
      callingApplication: callerApplication,
      operation: 'trigger',
      workspaceCustomApplicationId,
    });

    if (
      callingApplicationScope.type === 'all' ||
      coreWorkflowVersionIds.length === 0
    ) {
      return;
    }

    const coreWorkflows = await this.findFlatWorkflows({
      workspaceId,
      coreWorkflowIds: await this.findParentCoreWorkflowIds({
        workspaceId,
        coreWorkflowVersionIds,
      }),
    });

    const hasWorkflowOfAnotherApplication = coreWorkflows.some(
      ({ applicationId }) =>
        applicationId !== callingApplicationScope.applicationId,
    );

    if (hasWorkflowOfAnotherApplication) {
      throw new WorkflowQueryValidationException(
        `Application '${callingApplicationScope.applicationId}' cannot start a workflow owned by another application`,
        WorkflowQueryValidationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`An application can only start its own workflows.`,
        },
      );
    }
  }

  async assertCoreWorkflowsAreAccessibleOrThrow({
    workspaceId,
    coreWorkflowIds,
  }: {
    workspaceId: string;
    coreWorkflowIds: string[];
  }): Promise<void> {
    await this.assertLoadedCoreWorkflowsAreReadableOrThrow({
      workspaceId,
      coreWorkflows: await this.findFlatWorkflows({
        workspaceId,
        coreWorkflowIds,
      }),
    });
  }

  async assertCoreWorkflowVersionsArePermittedOrThrow({
    workspaceId,
    coreWorkflowVersionIds,
    permissionFlag,
  }: {
    workspaceId: string;
    coreWorkflowVersionIds: string[];
    permissionFlag: CoreWorkflowPermissionFlag;
  }): Promise<void> {
    if (coreWorkflowVersionIds.length === 0) {
      return;
    }

    await this.assertLoadedCoreWorkflowsArePermittedOrThrow({
      workspaceId,
      coreWorkflows: await this.findFlatWorkflows({
        workspaceId,
        coreWorkflowIds: await this.findParentCoreWorkflowIds({
          workspaceId,
          coreWorkflowVersionIds,
        }),
      }),
      permissionFlag,
    });
  }

  // The command menu lists every member's manual triggers in one read, so the rule comes back as a filter.
  async findInaccessibleWorkflowVersionIds({
    workspaceId,
    coreWorkflowVersionIds,
  }: {
    workspaceId: string;
    coreWorkflowVersionIds: string[];
  }): Promise<Set<string>> {
    if (coreWorkflowVersionIds.length === 0) {
      return new Set();
    }

    const coreWorkflowVersions = await this.findFlatWorkflowVersions({
      workspaceId,
      coreWorkflowVersionIds,
    });

    const coreWorkflows = await this.findFlatWorkflows({
      workspaceId,
      coreWorkflowIds: [
        ...new Set(
          coreWorkflowVersions
            .map(({ coreWorkflowId }) => coreWorkflowId)
            .filter(isDefined),
        ),
      ],
    });

    const isVisibleToCaller =
      await this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId,
        metadataName: 'workflow',
      });

    const inaccessibleCoreWorkflowIds = new Set(
      coreWorkflows
        .filter((coreWorkflow) => !isVisibleToCaller(coreWorkflow))
        .map(({ id }) => id),
    );

    return new Set(
      coreWorkflowVersions
        .filter(
          ({ coreWorkflowId }) =>
            isDefined(coreWorkflowId) &&
            inaccessibleCoreWorkflowIds.has(coreWorkflowId),
        )
        .map(({ id }) => id),
    );
  }

  private async findCoreWorkflowVersionWithWorkflow({
    workspaceId,
    coreWorkflowVersionId,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
  }): Promise<{
    coreWorkflowVersion: WorkflowVersionEntity;
    coreWorkflow: WorkflowEntity | null;
  } | null> {
    const coreWorkflowVersion =
      await this.coreWorkflowVersionRepository.findOne(workspaceId, {
        where: { id: coreWorkflowVersionId },
      });

    if (!isDefined(coreWorkflowVersion)) {
      return null;
    }

    if (!isDefined(coreWorkflowVersion.coreWorkflowId)) {
      return { coreWorkflowVersion, coreWorkflow: null };
    }

    const coreWorkflow = await this.coreWorkflowRepository.findOne(
      workspaceId,
      { where: { id: coreWorkflowVersion.coreWorkflowId } },
    );

    return { coreWorkflowVersion, coreWorkflow };
  }

  private async assertLoadedCoreWorkflowsAreEditableOrThrow({
    workspaceId,
    coreWorkflows,
  }: {
    workspaceId: string;
    coreWorkflows: Pick<
      WorkflowEntity,
      | 'id'
      | 'universalIdentifier'
      | 'applicationId'
      | 'isPrivate'
      | 'createdByUserWorkspaceId'
    >[];
  }): Promise<void> {
    await this.assertLoadedCoreWorkflowsArePermittedOrThrow({
      workspaceId,
      coreWorkflows,
      permissionFlag: ItemPermissionFlag.WORKFLOW_UPDATE,
    });

    await this.assertLoadedCoreWorkflowsAreNotManagedByApplicationOrThrow({
      workspaceId,
      coreWorkflows,
    });
  }

  private async assertLoadedCoreWorkflowsAreNotManagedByApplicationOrThrow({
    workspaceId,
    coreWorkflows,
  }: {
    workspaceId: string;
    coreWorkflows: Pick<WorkflowEntity, 'applicationId'>[];
  }): Promise<void> {
    if (coreWorkflows.length === 0) {
      return;
    }

    const { workspaceCustomFlatApplication, twentyStandardFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );

    if (
      coreWorkflows.some(
        (coreWorkflow) =>
          coreWorkflow.applicationId !== workspaceCustomFlatApplication.id &&
          coreWorkflow.applicationId !== twentyStandardFlatApplication.id,
      )
    ) {
      throw new WorkflowQueryValidationException(
        'Application workflows can only be changed by synchronizing their application',
        WorkflowQueryValidationExceptionCode.FORBIDDEN,
        {
          userFriendlyMessage: msg`This workflow is managed by an application and is read-only`,
        },
      );
    }
  }

  async assertLoadedCoreWorkflowsAreReadableOrThrow({
    workspaceId,
    coreWorkflows,
  }: {
    workspaceId: string;
    coreWorkflows: Pick<
      WorkflowEntity,
      'id' | 'universalIdentifier' | 'isPrivate' | 'createdByUserWorkspaceId'
    >[];
  }): Promise<void> {
    await this.assertLoadedCoreWorkflowsArePermittedOrThrow({
      workspaceId,
      coreWorkflows,
      permissionFlag: ItemPermissionFlag.WORKFLOW_READ,
    });
  }

  private async assertLoadedCoreWorkflowsArePermittedOrThrow({
    workspaceId,
    coreWorkflows,
    permissionFlag,
  }: {
    workspaceId: string;
    coreWorkflows: Pick<
      WorkflowEntity,
      'id' | 'universalIdentifier' | 'isPrivate' | 'createdByUserWorkspaceId'
    >[];
    permissionFlag: CoreWorkflowPermissionFlag;
  }): Promise<void> {
    // Read comes first, so a workflow the caller cannot see is always reported as missing.
    for (const requiredPermissionFlag of new Set<CoreWorkflowPermissionFlag>([
      ItemPermissionFlag.WORKFLOW_READ,
      permissionFlag,
    ])) {
      const isPermittedToCaller =
        await this.itemAccessService.buildIsPermittedToCaller({
          workspaceId,
          metadataName: 'workflow',
          permissionFlag: requiredPermissionFlag,
        });

      const refusedCoreWorkflow = coreWorkflows.find(
        (coreWorkflow) => !isPermittedToCaller(coreWorkflow),
      );

      if (isDefined(refusedCoreWorkflow)) {
        throw buildCoreWorkflowNotPermittedException({
          coreWorkflowId: refusedCoreWorkflow.id,
          permissionFlag: requiredPermissionFlag,
        });
      }
    }
  }

  private async findFlatWorkflows({
    workspaceId,
    coreWorkflowIds,
  }: {
    workspaceId: string;
    coreWorkflowIds: string[];
  }): Promise<FlatWorkflow[]> {
    if (coreWorkflowIds.length === 0) {
      return [];
    }

    const { flatWorkflowMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkflowMaps',
      ]);

    return findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: coreWorkflowIds,
      flatEntityMaps: flatWorkflowMaps,
    });
  }

  private async findFlatWorkflowVersions({
    workspaceId,
    coreWorkflowVersionIds,
  }: {
    workspaceId: string;
    coreWorkflowVersionIds: string[];
  }): Promise<FlatWorkflowVersion[]> {
    const { flatWorkflowVersionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkflowVersionMaps',
      ]);

    return findManyFlatEntityByIdInFlatEntityMaps({
      flatEntityIds: coreWorkflowVersionIds,
      flatEntityMaps: flatWorkflowVersionMaps,
    });
  }

  private async findParentCoreWorkflowIds({
    workspaceId,
    coreWorkflowVersionIds,
  }: {
    workspaceId: string;
    coreWorkflowVersionIds: string[];
  }): Promise<string[]> {
    const coreWorkflowVersions = await this.findFlatWorkflowVersions({
      workspaceId,
      coreWorkflowVersionIds,
    });

    return [
      ...new Set(
        coreWorkflowVersions
          .map(({ coreWorkflowId }) => coreWorkflowId)
          .filter(isDefined),
      ),
    ];
  }
}
