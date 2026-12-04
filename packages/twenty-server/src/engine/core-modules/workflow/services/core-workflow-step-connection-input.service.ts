import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString, isString } from '@sniptt/guards';
import { getConnectionInputProperties } from 'twenty-shared/logic-function';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { isWorkflowLogicFunctionAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/guards/is-workflow-logic-function-action.guard';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const throwUnusableConnection = (message: string): never => {
  throw new WorkflowVersionStepException(
    message,
    WorkflowVersionStepExceptionCode.INVALID_REQUEST,
    {
      userFriendlyMessage: msg`Pick one of your own connected accounts or one shared with the workspace.`,
    },
  );
};

// Apps act with the connection a step names in every run, automated ones included, so a step may only
// name a connection its editor could use: their own account or one shared with the workspace.
@Injectable()
export class CoreWorkflowStepConnectionInputService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectWorkspaceScopedRepository(ConnectionProviderEntity)
    private readonly connectionProviderRepository: WorkspaceScopedRepository<ConnectionProviderEntity>,
  ) {}

  async assertNewConnectionInputsAreUsableOrThrow({
    workspaceId,
    previousSteps,
    steps,
    requesterUserWorkspaceId,
  }: {
    workspaceId: string;
    previousSteps: WorkflowAction[] | null;
    steps: WorkflowAction[] | null;
    requesterUserWorkspaceId: string | null;
  }): Promise<void> {
    const logicFunctionSteps = (steps ?? []).filter(
      isWorkflowLogicFunctionAction,
    );

    if (logicFunctionSteps.length === 0) {
      return;
    }

    const { flatLogicFunctionMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatLogicFunctionMaps'] },
      );

    for (const step of logicFunctionSteps) {
      const { logicFunctionId, logicFunctionInput } = step.settings.input;

      const previousStep = previousSteps?.find(
        (candidateStep) => candidateStep.id === step.id,
      );
      const previousInput =
        isDefined(previousStep) && isWorkflowLogicFunctionAction(previousStep)
          ? previousStep.settings.input
          : undefined;
      const isSameLogicFunction =
        previousInput?.logicFunctionId === logicFunctionId;

      // Runs only grant connections for a literal function id, so a new one must be a real id
      if (!isSameLogicFunction && !isValidUuid(logicFunctionId)) {
        throw new WorkflowVersionStepException(
          'A logic function step must name its function by id',
          WorkflowVersionStepExceptionCode.INVALID_REQUEST,
          {
            userFriendlyMessage: msg`Pick the function this step runs from the list.`,
          },
        );
      }

      const logicFunction = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: logicFunctionId,
        flatEntityMaps: flatLogicFunctionMaps,
      });

      if (!isDefined(logicFunction)) {
        continue;
      }

      const inputSchema =
        logicFunction.workflowActionTriggerSettings?.inputSchema;
      const previousConnectionIdByPath = new Map(
        isSameLogicFunction
          ? getConnectionInputProperties({
              inputSchema,
              input: previousInput?.logicFunctionInput,
            }).map(({ propertyPath, value }) => [propertyPath.join('.'), value])
          : [],
      );

      for (const {
        propertyPath,
        connectionProviderName,
        value: connectionId,
      } of getConnectionInputProperties({
        inputSchema,
        input: logicFunctionInput,
      })) {
        if (
          !isDefined(connectionId) ||
          connectionId === '' ||
          connectionId ===
            previousConnectionIdByPath.get(propertyPath.join('.'))
        ) {
          continue;
        }

        await this.assertConnectionIsUsableOrThrow({
          workspaceId,
          applicationId: logicFunction.applicationId,
          connectionId,
          connectionProviderName,
          requesterUserWorkspaceId,
        });
      }
    }
  }

  private async assertConnectionIsUsableOrThrow({
    workspaceId,
    applicationId,
    connectionId,
    connectionProviderName,
    requesterUserWorkspaceId,
  }: {
    workspaceId: string;
    applicationId: string;
    connectionId: unknown;
    connectionProviderName: string | undefined;
    requesterUserWorkspaceId: string | null;
  }): Promise<void> {
    // A variable would resolve to an unchecked id at run time
    if (!isString(connectionId) || !isValidUuid(connectionId)) {
      return throwUnusableConnection(
        'A connection input must hold a connected account id',
      );
    }

    const connectedAccount = await this.connectedAccountRepository.findOne({
      where: {
        id: connectionId,
        workspaceId,
        applicationId,
        provider: ConnectedAccountProvider.APP,
      },
    });

    if (!isDefined(connectedAccount)) {
      return throwUnusableConnection(
        `Connection ${connectionId} does not belong to this step's application`,
      );
    }

    if (
      connectedAccount.scope === 'USER' &&
      connectedAccount.userWorkspaceId !== requesterUserWorkspaceId
    ) {
      return throwUnusableConnection(
        `Connection ${connectionId} is another member's personal account`,
      );
    }

    if (!isNonEmptyString(connectionProviderName)) {
      return;
    }

    const connectionProvider = isDefined(connectedAccount.connectionProviderId)
      ? await this.connectionProviderRepository.findOne(workspaceId, {
          where: { id: connectedAccount.connectionProviderId },
        })
      : null;

    if (connectionProvider?.name !== connectionProviderName) {
      return throwUnusableConnection(
        `Connection ${connectionId} is not a ${connectionProviderName} connection`,
      );
    }
  }
}
