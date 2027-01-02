import { Injectable } from '@nestjs/common';

import { resolveInput } from 'twenty-shared/utils';

import { AiEvaluationService } from 'src/engine/metadata-modules/ai/ai-evaluation/services/ai-evaluation.service';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/interfaces/workflow-action.interface';
import { type WorkflowActionInput } from 'src/modules/workflow/workflow-executor/types/workflow-action-input.type';
import { type WorkflowClassifyAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { type WorkflowActionOutput } from 'src/modules/workflow/workflow-executor/types/workflow-action-output.type';
import { WorkflowExecutionContextService } from 'src/modules/workflow/workflow-executor/services/workflow-execution-context.service';
import { buildEvaluationQuestions } from 'src/modules/workflow/workflow-executor/workflow-actions/classify/utils/build-evaluation-questions.util';

@Injectable()
export class ClassifyWorkflowAction implements WorkflowAction<WorkflowClassifyAction> {
  constructor(
    private readonly aiEvaluationService: AiEvaluationService,
    private readonly workflowExecutionContextService: WorkflowExecutionContextService,
  ) {}

  async execute({
    step,
    context,
    runInfo,
  }: WorkflowActionInput<WorkflowClassifyAction>): Promise<WorkflowActionOutput> {
    const { state, questions } = resolveInput(
      step.settings.input,
      context,
    ) as WorkflowClassifyAction['settings']['input'];

    const executionContext =
      await this.workflowExecutionContextService.getExecutionContext(runInfo);

    const userWorkspaceId =
      executionContext.authContext.type === 'user'
        ? executionContext.authContext.userWorkspaceId
        : null;

    const { answers, modelId: resolvedModelId } =
      await this.aiEvaluationService.evaluate({
        workspaceId: runInfo.workspaceId,
        userWorkspaceId,
        state,
        questions: buildEvaluationQuestions(questions),
      });

    return {
      result: {
        answers,
        modelId: resolvedModelId,
      },
    };
  }
}
