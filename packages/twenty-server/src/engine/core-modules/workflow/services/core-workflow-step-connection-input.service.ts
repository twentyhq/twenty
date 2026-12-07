import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { getConnectionInputProperties } from 'twenty-shared/logic-function';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { ConnectionProviderEntity } from 'src/engine/core-modules/application/connection-provider/connection-provider.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { isConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/utils/is-connected-account-usable-by-caller.util';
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

const buildUnusableConnectionException = ({ message }: { message: string }) =>
  new WorkflowVersionStepException(
    message,
    WorkflowVersionStepExceptionCode.INVALID_REQUEST,
    {
      userFriendlyMessage: msg`Pick one of your own connected accounts or one shared with the workspace.`,
    },
  );

@Injectable()
export class CoreWorkflowStepConnectionInputService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectWorkspaceScopedRepository(ConnectionProviderEntity)
    private readonly connectionProviderRepository: WorkspaceScopedRepository<ConnectionProviderEntity>,
  ) {}

  async assertConnectionInputsAreUsableOrThrow({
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
      const previousLogicFunctionId =
        isDefined(previousStep) && isWorkflowLogicFunctionAction(previousStep)
          ? previousStep.settings.input.logicFunctionId
          : undefined;

      // A run resolves a variable function id, whose connection inputs this check could not see
      if (
        isNonEmptyString(logicFunctionId) &&
        !isValidUuid(logicFunctionId) &&
        logicFunctionId !== previousLogicFunctionId
      ) {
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

      // Like Send Email: a value a field already holds stays, so other members can edit the rest of the step
      const previousConnectionIdByPath = new Map(
        isDefined(previousStep) &&
          isWorkflowLogicFunctionAction(previousStep) &&
          previousStep.settings.input.logicFunctionId === logicFunctionId
          ? getConnectionInputProperties({
              inputSchema,
              input: previousStep.settings.input.logicFunctionInput,
            }).map(({ propertyPath, value }) => [propertyPath.join('.'), value])
          : [],
      );

      for (const {
        propertyPath,
        connectionProviderUniversalIdentifier,
        value: connectionId,
      } of getConnectionInputProperties({
        inputSchema,
        input: logicFunctionInput,
      })) {
        if (
          !isNonEmptyString(connectionId) ||
          previousConnectionIdByPath.get(propertyPath.join('.')) ===
            connectionId
        ) {
          continue;
        }

        await this.assertConnectionIsUsableOrThrow({
          workspaceId,
          applicationId: logicFunction.applicationId,
          connectionId,
          connectionProviderUniversalIdentifier,
          requesterUserWorkspaceId,
        });
      }
    }
  }

  private async assertConnectionIsUsableOrThrow({
    workspaceId,
    applicationId,
    connectionId,
    connectionProviderUniversalIdentifier,
    requesterUserWorkspaceId,
  }: {
    workspaceId: string;
    applicationId: string;
    connectionId: string;
    connectionProviderUniversalIdentifier: string | undefined;
    requesterUserWorkspaceId: string | null;
  }): Promise<void> {
    // A variable would resolve to an unchecked id at run time
    if (!isValidUuid(connectionId)) {
      throw buildUnusableConnectionException({
        message: 'A connection input must hold a connected account id',
      });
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
      throw buildUnusableConnectionException({
        message: `Connection ${connectionId} does not belong to this step's application`,
      });
    }

    const isUsableByRequester = isDefined(requesterUserWorkspaceId)
      ? isConnectedAccountUsableByCaller({
          connectedAccount,
          userWorkspaceId: requesterUserWorkspaceId,
        })
      : connectedAccount.scope === 'WORKSPACE';

    if (!isUsableByRequester) {
      throw buildUnusableConnectionException({
        message: `Connection ${connectionId} is another member's personal account`,
      });
    }

    if (!isNonEmptyString(connectionProviderUniversalIdentifier)) {
      throw buildUnusableConnectionException({
        message:
          'This connection input sets no connectionProviderUniversalIdentifier',
      });
    }

    const connectionProvider = isDefined(connectedAccount.connectionProviderId)
      ? await this.connectionProviderRepository.findOne(workspaceId, {
          where: { id: connectedAccount.connectionProviderId },
        })
      : null;

    if (
      connectionProvider?.universalIdentifier !==
      connectionProviderUniversalIdentifier
    ) {
      throw buildUnusableConnectionException({
        message: `Connection ${connectionId} is not a connection of provider ${connectionProviderUniversalIdentifier}`,
      });
    }
  }
}
