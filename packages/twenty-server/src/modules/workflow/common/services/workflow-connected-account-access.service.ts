import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { getEventSchemaConnectionPropertyName } from 'twenty-shared/application';
import {
  isDefined,
  isValidUuid,
  isVariableReference,
} from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { type WorkflowEntity } from 'src/engine/core-modules/workflow/entities/workflow.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { collectConnectionInputValues } from 'src/modules/workflow/common/utils/collect-connection-input-values.util';
import { isConnectedAccountUsableByWorkflow } from 'src/modules/workflow/common/utils/is-connected-account-usable-by-workflow.util';
import { isWorkflowLogicFunctionAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/guards/is-workflow-logic-function-action.guard';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  WorkflowTriggerException,
  WorkflowTriggerExceptionCode,
} from 'src/modules/workflow/workflow-trigger/exceptions/workflow-trigger.exception';
import {
  WorkflowTriggerType,
  type WorkflowTrigger,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

@Injectable()
export class WorkflowConnectedAccountAccessService {
  constructor(
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async areConnectedAccountsUsable({
    workspaceId,
    connectedAccountIds,
    applicationId,
    userWorkspaceId,
    consentedConnectedAccountIds,
  }: {
    workspaceId: string;
    connectedAccountIds: string[];
    applicationId: string;
    userWorkspaceId: string | null;
    consentedConnectedAccountIds?: string[];
  }): Promise<boolean> {
    if (connectedAccountIds.length === 0) {
      return true;
    }

    if (!connectedAccountIds.every(isValidUuid)) {
      return false;
    }

    const connectedAccounts = await this.connectedAccountRepository.find({
      where: { id: In(connectedAccountIds), workspaceId },
      select: {
        id: true,
        applicationId: true,
        scope: true,
        userWorkspaceId: true,
        archivedAt: true,
      },
    });

    const connectedAccountsById = new Map(
      connectedAccounts.map((connectedAccount) => [
        connectedAccount.id,
        connectedAccount,
      ]),
    );

    return connectedAccountIds.every((connectedAccountId) =>
      isConnectedAccountUsableByWorkflow({
        connectedAccount: connectedAccountsById.get(connectedAccountId) ?? null,
        applicationId,
        userWorkspaceId,
        consentedConnectedAccountIds,
      }),
    );
  }

  // Variables resolve at run time, where LogicFunctionWorkflowAction checks them
  async assertVersionConnectedAccountsAreUsableOrThrow({
    workspaceId,
    workflow,
    trigger,
    steps,
    userWorkspaceId,
    isTriggerConnectedAccountRequired,
  }: {
    workspaceId: string;
    workflow: Pick<WorkflowEntity, 'id' | 'applicationId'>;
    trigger: WorkflowTrigger | null;
    steps: WorkflowAction[];
    userWorkspaceId: string | null;
    isTriggerConnectedAccountRequired: boolean;
  }): Promise<void> {
    await this.assertAppEventTriggerConnectedAccountIsUsableOrThrow({
      workspaceId,
      workflow,
      trigger,
      userWorkspaceId,
      isTriggerConnectedAccountRequired,
    });

    await this.assertLogicFunctionStepConnectedAccountsAreUsableOrThrow({
      workspaceId,
      workflow,
      steps,
      userWorkspaceId,
    });
  }

  private async assertAppEventTriggerConnectedAccountIsUsableOrThrow({
    workspaceId,
    workflow,
    trigger,
    userWorkspaceId,
    isTriggerConnectedAccountRequired,
  }: {
    workspaceId: string;
    workflow: Pick<WorkflowEntity, 'id' | 'applicationId'>;
    trigger: WorkflowTrigger | null;
    userWorkspaceId: string | null;
    isTriggerConnectedAccountRequired: boolean;
  }): Promise<void> {
    if (trigger?.type !== WorkflowTriggerType.APP_EVENT) {
      return;
    }

    const { connectedAccountId } = trigger.settings;

    if (!isDefined(connectedAccountId) && !isTriggerConnectedAccountRequired) {
      return;
    }

    const { flatEventMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatEventMetadataMaps'] },
      );

    const flatEventMetadata = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: flatEventMetadataMaps,
      universalIdentifier: trigger.settings.eventUniversalIdentifier,
    });

    if (
      !isDefined(flatEventMetadata) ||
      flatEventMetadata.applicationId === workflow.applicationId ||
      !isDefined(getEventSchemaConnectionPropertyName(flatEventMetadata.schema))
    ) {
      return;
    }

    if (
      !isDefined(connectedAccountId) ||
      !(await this.areConnectedAccountsUsable({
        workspaceId,
        connectedAccountIds: [connectedAccountId],
        applicationId: flatEventMetadata.applicationId,
        userWorkspaceId,
      }))
    ) {
      throw new WorkflowTriggerException(
        `App event trigger of workflow '${workflow.id}' has no account usable by the acting member`,
        WorkflowTriggerExceptionCode.INVALID_WORKFLOW_TRIGGER,
        {
          userFriendlyMessage: msg`Choose an account of yours, or one shared with the workspace, for this trigger`,
        },
      );
    }
  }

  private async assertLogicFunctionStepConnectedAccountsAreUsableOrThrow({
    workspaceId,
    workflow,
    steps,
    userWorkspaceId,
  }: {
    workspaceId: string;
    workflow: Pick<WorkflowEntity, 'id' | 'applicationId'>;
    steps: WorkflowAction[];
    userWorkspaceId: string | null;
  }): Promise<void> {
    const logicFunctionSteps = steps.filter(isWorkflowLogicFunctionAction);

    if (logicFunctionSteps.length === 0) {
      return;
    }

    const { flatLogicFunctionMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatLogicFunctionMaps'] },
      );

    for (const step of logicFunctionSteps) {
      const logicFunction = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: step.settings.input.logicFunctionId,
        flatEntityMaps: flatLogicFunctionMaps,
      });

      if (
        !isDefined(logicFunction) ||
        logicFunction.applicationId === workflow.applicationId
      ) {
        continue;
      }

      const connectedAccountIds = collectConnectionInputValues({
        input: step.settings.input.logicFunctionInput ?? {},
        properties:
          logicFunction.workflowActionTriggerSettings?.inputSchema?.[0]
            ?.properties,
      }).filter(
        (value): value is string =>
          isNonEmptyString(value) && !isVariableReference(value),
      );

      if (
        !(await this.areConnectedAccountsUsable({
          workspaceId,
          connectedAccountIds,
          applicationId: logicFunction.applicationId,
          userWorkspaceId,
        }))
      ) {
        throw new WorkflowTriggerException(
          `Step '${step.id}' of workflow '${workflow.id}' uses an account the acting member cannot use`,
          WorkflowTriggerExceptionCode.INVALID_WORKFLOW_TRIGGER,
          {
            userFriendlyMessage: msg`Step "${step.name}" uses an account that is neither yours nor shared with the workspace`,
          },
        );
      }
    }
  }
}
