import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import isEqual from 'lodash.isequal';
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
import {
  type WorkflowAction,
  type WorkflowLogicFunctionAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const buildUnusableConnectionException = ({ message }: { message: string }) =>
  new WorkflowVersionStepException(
    message,
    WorkflowVersionStepExceptionCode.INVALID_REQUEST,
    {
      userFriendlyMessage: msg`Pick one of your own connected accounts or one shared with the workspace.`,
    },
  );

// Omitted when empty so steps without connections keep the shape app manifests produce
const withApprovedConnectionIds = ({
  step,
  approvedConnectionIds,
}: {
  step: WorkflowLogicFunctionAction;
  approvedConnectionIds: string[];
}): WorkflowLogicFunctionAction => {
  const { approvedConnectionIds: _callerApprovedConnectionIds, ...settings } =
    step.settings;

  return {
    ...step,
    settings:
      approvedConnectionIds.length > 0
        ? { ...settings, approvedConnectionIds }
        : settings,
  };
};

@Injectable()
export class CoreWorkflowStepConnectionInputService {
  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectWorkspaceScopedRepository(ConnectionProviderEntity)
    private readonly connectionProviderRepository: WorkspaceScopedRepository<ConnectionProviderEntity>,
  ) {}

  async approveConnectionInputsOrThrow({
    workspaceId,
    previousSteps,
    steps,
    requesterUserWorkspaceId,
  }: {
    workspaceId: string;
    previousSteps: WorkflowAction[] | null;
    steps: WorkflowAction[] | null;
    requesterUserWorkspaceId: string | null;
  }): Promise<WorkflowAction[] | null> {
    if (!isDefined(steps) || !steps.some(isWorkflowLogicFunctionAction)) {
      return steps;
    }

    const { flatLogicFunctionMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        { workspaceId, flatMapsKeys: ['flatLogicFunctionMaps'] },
      );

    const approvedSteps: WorkflowAction[] = [];

    for (const step of steps) {
      if (!isWorkflowLogicFunctionAction(step)) {
        approvedSteps.push(step);
        continue;
      }

      const { logicFunctionId, logicFunctionInput } = step.settings.input;

      const previousStep = previousSteps?.find(
        (candidateStep) => candidateStep.id === step.id,
      );
      const previousSettings =
        isDefined(previousStep) && isWorkflowLogicFunctionAction(previousStep)
          ? previousStep.settings
          : undefined;
      const isSameLogicFunction =
        previousSettings?.input.logicFunctionId === logicFunctionId;
      // Edits elsewhere in the workflow resave this step as is; they must not re-check it
      const isUnchangedInput =
        isDefined(previousSettings) &&
        isEqual(previousSettings.input, step.settings.input);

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
        approvedSteps.push(
          withApprovedConnectionIds({ step, approvedConnectionIds: [] }),
        );
        continue;
      }

      const previouslyApprovedConnectionIds = new Set(
        isSameLogicFunction
          ? (previousSettings?.approvedConnectionIds ?? [])
          : [],
      );
      const previousConnectionIdByPath = new Map(
        isSameLogicFunction && isDefined(previousSettings)
          ? getConnectionInputProperties({
              inputSchema:
                logicFunction.workflowActionTriggerSettings?.inputSchema,
              input: previousSettings.input.logicFunctionInput,
            }).map(({ propertyPath, value }) => [propertyPath.join('.'), value])
          : [],
      );
      const approvedConnectionIds: string[] = [];

      for (const {
        propertyPath,
        connectionProviderUniversalIdentifier,
        value: connectionId,
      } of getConnectionInputProperties({
        inputSchema: logicFunction.workflowActionTriggerSettings?.inputSchema,
        input: logicFunctionInput,
      })) {
        if (!isNonEmptyString(connectionId)) {
          continue;
        }

        // An approval holds only in the field it was given for, whose provider was checked
        if (
          previouslyApprovedConnectionIds.has(connectionId) &&
          previousConnectionIdByPath.get(propertyPath.join('.')) ===
            connectionId
        ) {
          approvedConnectionIds.push(connectionId);
          continue;
        }

        if (isUnchangedInput) {
          continue;
        }

        await this.assertConnectionIsUsableOrThrow({
          workspaceId,
          applicationId: logicFunction.applicationId,
          connectionId,
          connectionProviderUniversalIdentifier,
          requesterUserWorkspaceId,
        });

        approvedConnectionIds.push(connectionId);
      }

      approvedSteps.push(
        withApprovedConnectionIds({ step, approvedConnectionIds }),
      );
    }

    return approvedSteps;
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
