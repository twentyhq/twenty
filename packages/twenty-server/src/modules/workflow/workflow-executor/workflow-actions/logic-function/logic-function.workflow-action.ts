import { Injectable } from '@nestjs/common';

import { isString } from '@sniptt/guards';
import {
  isDefined,
  isVariableReference,
  resolveInput,
} from 'twenty-shared/utils';

import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';

import { LogicFunctionFilesInputService } from 'src/engine/core-modules/logic-function/logic-function-files-input/services/logic-function-files-input.service';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { WorkflowConnectedAccountAccessService } from 'src/modules/workflow/common/services/workflow-connected-account-access.service';
import { collectConnectionInputValues } from 'src/modules/workflow/common/utils/collect-connection-input-values.util';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { WorkflowRunWorkspaceService } from 'src/modules/workflow/workflow-runner/workflow-run/workflow-run.workspace-service';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { getUserFromAuthContext } from 'src/modules/workflow/workflow-executor/utils/get-user-from-auth-context.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import {
  WorkflowStepExecutorException,
  WorkflowStepExecutorExceptionCode,
} from 'src/modules/workflow/workflow-executor/exceptions/workflow-step-executor.exception';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { findStepOrThrow } from 'src/modules/workflow/workflow-executor/utils/find-step-or-throw.util';
import { isWorkflowLogicFunctionAction } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/guards/is-workflow-logic-function-action.guard';
import { WorkflowLogicFunctionActionInput } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/types/workflow-logic-function-action-input.type';

@Injectable()
export class LogicFunctionWorkflowAction implements WorkflowAction {
  constructor(
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly logicFunctionFilesInputService: LogicFunctionFilesInputService,
    private readonly workflowConnectedAccountAccessService: WorkflowConnectedAccountAccessService,
    private readonly workflowRunService: WorkflowRunWorkspaceService,
  ) {}

  async execute({
    currentStepId,
    steps,
    context,
    runInfo,
  }: WorkflowActionInput): Promise<WorkflowActionOutput> {
    const step = findStepOrThrow({
      stepId: currentStepId,
      steps,
    });

    if (!isWorkflowLogicFunctionAction(step)) {
      throw new WorkflowStepExecutorException(
        'Step is not a logic function action',
        WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
      );
    }

    const workflowActionInput = resolveInput(
      step.settings.input,
      context,
    ) as WorkflowLogicFunctionActionInput;

    const { workspaceId } = runInfo;

    const { flatLogicFunctionMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatLogicFunctionMaps'],
        },
      );

    const logicFunction = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: workflowActionInput.logicFunctionId,
      flatEntityMaps: flatLogicFunctionMaps,
    });

    if (!logicFunction) {
      throw new WorkflowStepExecutorException(
        `Logic function with id ${workflowActionInput.logicFunctionId} not found`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
      );
    }

    if (!isDefined(logicFunction.workflowActionTriggerSettings)) {
      throw new WorkflowStepExecutorException(
        `Logic function ${logicFunction.name} is not exposed as a workflow action`,
        WorkflowStepExecutorExceptionCode.INVALID_STEP_TYPE,
      );
    }

    const { authContext, application } =
      await this.workflowExecutionContextService.getExecutionContext(runInfo);

    this.workflowExecutionContextService.assertRunApplicationCanTriggerStepTargetOrThrow(
      {
        executionContext: { authContext, application },
        targetApplicationId: logicFunction.applicationId,
        targetLabel: `Logic function "${logicFunction.name}"`,
      },
    );

    if (logicFunction.applicationId !== application.id) {
      const connectionProperties =
        logicFunction.workflowActionTriggerSettings.inputSchema?.[0]
          ?.properties;

      await this.assertConnectionInputsAreUsableOrThrow({
        runInfo,
        connectionInputValues: collectConnectionInputValues({
          input: workflowActionInput.logicFunctionInput,
          properties: connectionProperties,
        }),
        writtenConnectionInputValues: collectConnectionInputValues({
          input: step.settings.input.logicFunctionInput ?? {},
          properties: connectionProperties,
        }),
        applicationId: logicFunction.applicationId,
        userWorkspaceId:
          getUserFromAuthContext(authContext).userWorkspaceId ?? null,
        logicFunctionName: logicFunction.name,
      });
    }

    const payload =
      await this.logicFunctionFilesInputService.resolveFilesInputs({
        input: workflowActionInput.logicFunctionInput,
        inputSchema: logicFunction.workflowActionTriggerSettings.inputSchema,
        workspaceId,
      });

    const result = await this.logicFunctionExecutorService.execute({
      logicFunctionId: workflowActionInput.logicFunctionId,
      workspaceId,
      payload,
      ...getUserFromAuthContext(authContext),
    });

    if (result.error) {
      return { error: result.error.errorMessage };
    }

    return { result: result.data || {} };
  }

  // Inputs can come from variables, so the activation check alone is not enough.
  // A manual run acts as its runner; an automatic run only uses accounts written into the workflow.
  private async assertConnectionInputsAreUsableOrThrow({
    runInfo,
    connectionInputValues,
    writtenConnectionInputValues,
    applicationId,
    userWorkspaceId,
    logicFunctionName,
  }: {
    runInfo: WorkflowActionInput['runInfo'];
    connectionInputValues: unknown[];
    writtenConnectionInputValues: unknown[];
    applicationId: string;
    userWorkspaceId: string | null;
    logicFunctionName: string;
  }): Promise<void> {
    const nonEmptyValues = connectionInputValues.filter(
      (value) => isDefined(value) && value !== '',
    );

    if (nonEmptyValues.length === 0) {
      return;
    }
    const connectedAccountIds = nonEmptyValues.filter(
      (value): value is string => isString(value),
    );

    const consentedConnectedAccountIds = isDefined(userWorkspaceId)
      ? []
      : await this.getConsentedConnectedAccountIds({
          runInfo,
          writtenConnectionInputValues,
        });

    const areUsable =
      connectedAccountIds.length === nonEmptyValues.length &&
      (await this.workflowConnectedAccountAccessService.areConnectedAccountsUsable(
        {
          workspaceId: runInfo.workspaceId,
          connectedAccountIds,
          applicationId,
          userWorkspaceId,
          consentedConnectedAccountIds,
        },
      ));

    if (!areUsable) {
      throw new WorkflowStepExecutorException(
        `Logic function "${logicFunctionName}" received an account this run cannot use`,
        WorkflowStepExecutorExceptionCode.FORBIDDEN,
      );
    }
  }

  private async getConsentedConnectedAccountIds({
    runInfo,
    writtenConnectionInputValues,
  }: {
    runInfo: WorkflowActionInput['runInfo'];
    writtenConnectionInputValues: unknown[];
  }): Promise<string[]> {
    const workflowRun =
      await this.workflowRunService.getWorkflowRunOrFail(runInfo);
    const trigger = workflowRun.state?.flow?.trigger;
    const triggerConnectedAccountId =
      trigger?.type === WorkflowTriggerType.APP_EVENT
        ? trigger.settings.connectedAccountId
        : undefined;

    return [triggerConnectedAccountId, ...writtenConnectionInputValues].filter(
      (value): value is string =>
        isString(value) && !isVariableReference(value),
    );
  }
}
