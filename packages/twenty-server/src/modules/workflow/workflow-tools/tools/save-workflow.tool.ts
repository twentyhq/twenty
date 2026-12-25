import { isNonEmptyString } from '@sniptt/guards';
import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import {
  isWorkflowAiAgentGenerateStep,
  TRIGGER_STEP_ID,
  workflowActionSchema,
  WorkflowActionType,
  workflowTriggerSchema,
} from 'twenty-shared/workflow';
import { z } from 'zod';

import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { MAX_INLINE_TOOL_OUTPUT_BYTES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-inline-tool-output-bytes.constant';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type CoreWorkflowVersionDTO } from 'src/engine/core-modules/workflow/dtos/core-workflow-version.dto';
import { WorkflowVersionStatus as CoreWorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { CoreWorkflowLifecycleWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-lifecycle.workspace-service';
import { CoreWorkflowListService } from 'src/engine/core-modules/workflow/services/core-workflow-list.service';
import { CoreWorkflowMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-mutation.workspace-service';
import { CoreWorkflowVersionListService } from 'src/engine/core-modules/workflow/services/core-workflow-version-list.service';
import { CoreWorkflowVersionMutationWorkspaceService } from 'src/engine/core-modules/workflow/services/core-workflow-version-mutation.workspace-service';
import { CoreWorkflowVersionWriteService } from 'src/engine/core-modules/workflow/services/core-workflow-version-write.service';
import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import {
  assembleWorkflowVersionContent,
  type WorkflowVersionEdge,
} from 'src/modules/workflow/workflow-builder/utils/assemble-workflow-version-content.util';
import { WorkflowSchemaWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-schema/workflow-schema.workspace-service';
import { WorkflowVersionValidationWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-validation/workflow-version-validation.workspace-service';
import { WorkflowAiAgentStepAgentService } from 'src/modules/workflow/workflow-builder/workflow-version-step/services/workflow-ai-agent-step-agent.service';
import { WorkflowVersionStepOperationsWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-version-step/workflow-version-step-operations.workspace-service';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { workflowStepConnectionOptionsSchema } from 'src/modules/workflow/workflow-tools/tools/schemas/workflow-step-connection-options.schema';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { type WorkflowToolContext } from 'src/modules/workflow/workflow-tools/types/workflow-tool-context.type';
import { assertIfElseStepsEndWithElseBranchOrThrow } from 'src/modules/workflow/workflow-tools/utils/assert-if-else-steps-end-with-else-branch-or-throw.util';
import { buildWorkflowToolFailureOutput } from 'src/modules/workflow/workflow-tools/utils/build-workflow-tool-failure-output.util';
import { buildWorkflowValidationReport } from 'src/modules/workflow/workflow-tools/utils/build-workflow-validation-report.util';
import { describeWorkflowValidationReport } from 'src/modules/workflow/workflow-tools/utils/describe-workflow-validation-report.util';
import { findCurrentCoreWorkflowVersion } from 'src/modules/workflow/workflow-tools/utils/find-current-core-workflow-version.util';
import { type WorkflowTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const saveWorkflowSchema = z
  .strictObject({
    coreWorkflowId: z
      .uuid()
      .optional()
      .describe(
        'The workflow to update, as returned by list_workflows. Omit to create a new workflow.',
      ),
    name: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe(
        'The workflow name. Required to create a workflow; renames it when updating.',
      ),
    trigger: workflowTriggerSchema,
    steps: z
      .array(workflowActionSchema)
      .describe(
        'Every step of the workflow. When updating, steps left out are removed.',
      ),
    edges: z
      .array(
        z.strictObject({
          source: z
            .string()
            .describe(
              'The ID of the source step (use "trigger" for trigger step)',
            ),
          target: z.string().describe('The ID of the target step'),
          sourceConnectionOptions:
            workflowStepConnectionOptionsSchema.optional(),
        }),
      )
      .optional()
      .describe(
        "Connections to add on top of each step's own nextStepIds, IF_ELSE branches and ITERATOR loop settings",
      ),
    activate: z
      .boolean()
      .optional()
      .describe(
        'Activate the saved version once it has no validation issues (default: false)',
      ),
    dryRun: z
      .boolean()
      .optional()
      .describe(
        'Validate the graph and compute output schemas without saving anything (default: false)',
      ),
  })
  .refine(
    ({ coreWorkflowId, name }) => isDefined(coreWorkflowId) || isDefined(name),
    'Pass name to create a workflow, or coreWorkflowId to update one',
  );

type SaveWorkflowInput = z.infer<typeof saveWorkflowSchema>;

type WorkflowContent = {
  trigger: WorkflowTrigger;
  steps: WorkflowAction[];
};

type SavedWorkflowVersion = {
  coreWorkflowId: string;
  coreWorkflowVersionId: string;
  name: string;
};

const compactSavedWorkflowOutput = (output: ToolOutput): ToolOutput => {
  if (
    !isDefined(output.result) ||
    !('outputSchemas' in output.result) ||
    Buffer.byteLength(JSON.stringify(output, null, 2)) <=
      MAX_INLINE_TOOL_OUTPUT_BYTES
  ) {
    return output;
  }

  // Schemas can be fetched again. The save and activation outcomes cannot.
  const { outputSchemas: _outputSchemas, ...receipt } = output.result;

  return {
    ...output,
    result: { ...receipt, outputSchemasOmitted: true },
  };
};

@DefineTool({
  name: 'save_workflow',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isDestructive: true,
  description: `Create or update a workflow from its whole graph: trigger, steps and their connections.

- Without coreWorkflowId it creates a workflow (name is required).
- With coreWorkflowId it replaces the workflow's draft with this graph. A workflow without a draft (active or deactivated) gets a new draft, and its published version keeps running until the draft is activated. Read the graph with get_workflow, change it, and send it back whole: steps left out are removed.
- Connections come from each step's nextStepIds, IF_ELSE branches and ITERATOR loop settings, as get_workflow returns them; edges adds connections on top, which is the simplest way to wire a new graph.
- If the user wants a result stored on a record, inspect the target object's fields before choosing a destination or declaring it missing. Include an explicit write on each applicable path. Branching alone leaves the record unchanged.
- Saves return activation issues, warnings and output schemas when they fit. Use dryRun: true to validate without saving. Save only when authorized and get approval before changing the target object's schema.
- activate: true activates the saved version when it has no issues.

CRITICAL SCHEMA REQUIREMENTS:
- Trigger type MUST be one of: DATABASE_EVENT, MANUAL, CRON, WEBHOOK
- NEVER use "RECORD_CREATED" - this is invalid. Use "DATABASE_EVENT" instead.
- Each step MUST include: id (must be a valid UUID), name, type, valid, settings
- CREATE_RECORD actions MUST have objectName and objectRecord in settings.input
- objectRecord must contain actual field values, not just field names
- Only UPDATE_RECORD takes settings.input.fieldsToUpdate: the fields to write, each with its value in objectRecord. CREATE_RECORD and UPSERT_RECORD write every field in objectRecord and refuse fieldsToUpdate
- RICH_TEXT fields (e.g. a note/task "body") MUST be an object, not a string: { "markdown": "your text, may contain {{variables}}" }. A bare string is rejected.
- Use "trigger" as the id for the trigger step in edges
- New steps are laid out automatically and existing steps keep their position; do not provide coordinates
- settings.outputSchema can be {}: Twenty computes it for ITERATOR steps and derives it for record, form and trigger steps. For HTTP_REQUEST steps, set settings.expectedOutputSchema to an example response so later steps can reference its fields

ITERATOR steps (loops):
- An edge leaving an ITERATOR only enters the loop body when it carries sourceConnectionOptions: { connectedStepType: "ITERATOR", settings: { isConnectedToLoop: true } }. Without it the target is placed after the loop instead.
- The last step of the loop body must have an edge back to the ITERATOR, otherwise the loop runs a single iteration.
- An ITERATOR with an empty loop body does not fail: it completes immediately and {{<iterator-id>.currentItem}} resolves to undefined for every step downstream.

Common mistakes to avoid:
- Using "RECORD_CREATED" instead of "DATABASE_EVENT"
- Missing the "name" and "valid" fields in steps
- Missing the "objectRecord" field in CREATE_RECORD actions
- Omitting settings.input.code on new CODE steps: write the TypeScript source there (exporting \`main\` as an async arrow function, \`export const main = async (params: { ... }) => { ... }\`, whose params object is settings.input.logicFunctionInput itself, so a logicFunctionInput key "count" is read as params.count, not params.logicFunctionInput.count); do not set settings.input.logicFunctionId.
- Setting an AI_AGENT step's agentId without being asked to run that agent: a step without agentId carries its own settings.input.instructions (system prompt), prompt (the message sent on each run), modelId, responseFormat and scope (the objects it may read or change, same shape as a role manifest's permissions, with object universal identifiers; no data access when unset). A step with agentId runs that existing agent: the agent supplies the instructions, model and permissions, and its response format unless the step sets settings.input.responseFormat.

Variable references: {{trigger.properties.after.fieldName}} for a DATABASE_EVENT trigger's record ({{trigger.properties.before.fieldName}} for deleted events), {{trigger.payload.fieldName}} for a MANUAL trigger's selected record, {{trigger.fieldName}} for a WEBHOOK trigger's request body, {{<step-id>.fieldName}} for step outputs (step-id is the step's UUID, not its name). The path mirrors the step's output schema exactly and is addressed directly; Twenty does not add a "result" wrapper. A FIND_RECORDS step exposes {{<find-step-id>.all}} and {{<find-step-id>.first.id}}, not {{<find-step-id>.result.all}}.

Returns the coreWorkflowId and coreWorkflowVersionId the other workflow tools expect. If outputSchemasOmitted is true and you need trigger or step schemas, call save_workflow with coreWorkflowId, the same graph and dryRun: true. To recover the graph first, use get_workflow with both IDs.`,
})
export class SaveWorkflowTool extends WorkflowBaseTool<
  typeof saveWorkflowSchema
> {
  readonly inputSchema = saveWorkflowSchema;

  constructor(
    private readonly coreWorkflowMutationService: CoreWorkflowMutationWorkspaceService,
    private readonly coreWorkflowLifecycleService: CoreWorkflowLifecycleWorkspaceService,
    private readonly coreWorkflowListService: CoreWorkflowListService,
    private readonly coreWorkflowVersionListService: CoreWorkflowVersionListService,
    private readonly coreWorkflowVersionMutationService: CoreWorkflowVersionMutationWorkspaceService,
    private readonly coreWorkflowVersionWriteService: CoreWorkflowVersionWriteService,
    private readonly workflowAiAgentStepAgentService: WorkflowAiAgentStepAgentService,
    private readonly workflowVersionStepOperationsService: WorkflowVersionStepOperationsWorkspaceService,
    private readonly workflowSchemaService: WorkflowSchemaWorkspaceService,
    private readonly workflowVersionValidationService: WorkflowVersionValidationWorkspaceService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof saveWorkflowSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);
    const { coreWorkflowId } = parameters;

    try {
      const baseVersion = isDefined(coreWorkflowId)
        ? await this.findBaseVersionOrThrow({
            workspaceId: context.workspaceId,
            coreWorkflowId,
          })
        : undefined;

      const content = keepExistingPositions({
        content: assembleContent(parameters),
        baseVersion,
      });

      await this.assertNewStepsCanBeSavedOrThrow({
        workspaceId: context.workspaceId,
        steps: content.steps,
        baseVersion,
      });

      if (parameters.dryRun) {
        return await this.checkWithoutSaving({
          context,
          coreWorkflowId,
          content,
        });
      }

      const savedVersion =
        isDefined(coreWorkflowId) && isDefined(baseVersion)
          ? await this.updateWorkflow({
              context,
              coreWorkflowId,
              name: parameters.name,
              content,
              baseVersion,
            })
          : await this.createWorkflow({
              context,
              name: parameters.name ?? '',
              content,
            });

      const output = await this.checkAndActivate({
        context,
        savedVersion,
        shouldActivate: parameters.activate ?? false,
      });

      return compactSavedWorkflowOutput(output);
    } catch (error) {
      return buildWorkflowToolFailureOutput({
        error,
        messagePrefix: 'Failed to save workflow, nothing was saved',
      });
    }
  }

  private async findBaseVersionOrThrow({
    workspaceId,
    coreWorkflowId,
  }: {
    workspaceId: string;
    coreWorkflowId: string;
  }): Promise<CoreWorkflowVersionDTO> {
    const baseVersion = findCurrentCoreWorkflowVersion(
      await this.coreWorkflowVersionListService.findManyByCoreWorkflowId({
        workspaceId,
        callerApplication: undefined,
        coreWorkflowId,
      }),
    );

    // the version list carries no trigger or steps
    const baseVersionContent = isDefined(baseVersion)
      ? await this.coreWorkflowVersionListService.findOneByCoreWorkflowVersionId(
          {
            workspaceId,
            callerApplication: undefined,
            coreWorkflowVersionId: baseVersion.id,
          },
        )
      : null;

    if (!isDefined(baseVersionContent)) {
      throw new WorkflowVersionStepException(
        `Workflow ${coreWorkflowId} not found`,
        WorkflowVersionStepExceptionCode.NOT_FOUND,
      );
    }

    return baseVersionContent;
  }

  private async assertNewStepsCanBeSavedOrThrow({
    workspaceId,
    steps,
    baseVersion,
  }: {
    workspaceId: string;
    steps: WorkflowAction[];
    baseVersion: CoreWorkflowVersionDTO | undefined;
  }): Promise<void> {
    assertIfElseStepsEndWithElseBranchOrThrow(steps);

    const existingStepsById = new Map(
      (baseVersion?.steps ?? []).map((step) => [step.id, step]),
    );

    const newSteps = steps.filter((step) => !existingStepsById.has(step.id));

    const newCodeStepWithoutSource = newSteps.find(
      (step) =>
        step.type === WorkflowActionType.CODE &&
        !isNonEmptyString(step.settings.input.code),
    );

    if (isDefined(newCodeStepWithoutSource)) {
      throw new WorkflowVersionStepException(
        `CODE step ${newCodeStepWithoutSource.id} must carry its TypeScript source in settings.input.code.`,
        WorkflowVersionStepExceptionCode.INVALID_REQUEST,
      );
    }

    for (const type of new Set(newSteps.map((step) => step.type))) {
      await this.workflowVersionStepOperationsService.assertActionTypeEnabled({
        type,
        workspaceId,
      });
    }

    const newAgentIds = new Set(
      steps.flatMap((step) => {
        const agentId = findReusedAgentId(step);
        const existingStep = existingStepsById.get(step.id);

        if (!isDefined(agentId)) {
          return [];
        }

        return isDefined(existingStep) &&
          findReusedAgentId(existingStep) === agentId
          ? []
          : [agentId];
      }),
    );

    await Promise.all(
      [...newAgentIds].map((agentId) =>
        this.workflowAiAgentStepAgentService.findAgentRunnableByNewStepOrThrow({
          agentId,
          workspaceId,
        }),
      ),
    );
  }

  private async checkWithoutSaving({
    context,
    coreWorkflowId,
    content,
  }: {
    context: WorkflowToolContext;
    coreWorkflowId: string | undefined;
    content: WorkflowContent;
  }): Promise<ToolOutput> {
    const coreWorkflow = isDefined(coreWorkflowId)
      ? await this.coreWorkflowListService.findOneById({
          workspaceId: context.workspaceId,
          callerApplication: undefined,
          coreWorkflowId,
        })
      : null;

    const steps =
      (await this.workflowSchemaService.enrichStepsOutputSchema({
        trigger: content.trigger,
        steps: content.steps,
        workspaceId: context.workspaceId,
      })) ?? [];

    const validationReport = buildWorkflowValidationReport(
      await this.workflowVersionValidationService.validate({
        workspaceId: context.workspaceId,
        // a saved new workflow lands in the workspace custom application
        applicationId:
          coreWorkflow?.applicationId ??
          context.authContext.workspace.workspaceCustomApplicationId,
        trigger: content.trigger,
        steps,
      }),
    );

    return {
      success: true,
      message: `Dry run, nothing was saved. ${describeWorkflowValidationReport(validationReport)}`,
      result: {
        ...validationReport,
        outputSchemas: await this.buildOutputSchemas({
          context,
          trigger: content.trigger,
          steps,
        }),
      },
    };
  }

  private async createWorkflow({
    context,
    name,
    content,
  }: {
    context: WorkflowToolContext;
    name: string;
    content: WorkflowContent;
  }): Promise<SavedWorkflowVersion> {
    const { coreWorkflow, coreWorkflowVersionId } =
      await this.coreWorkflowMutationService.createWorkflowWithContent({
        workspaceId: context.workspaceId,
        authContext: context.authContext,
        name,
        trigger: content.trigger,
        steps: content.steps,
        edges: [],
      });

    return { coreWorkflowId: coreWorkflow.id, coreWorkflowVersionId, name };
  }

  private async updateWorkflow({
    context,
    coreWorkflowId,
    name,
    content,
    baseVersion,
  }: {
    context: WorkflowToolContext;
    coreWorkflowId: string;
    name: string | undefined;
    content: WorkflowContent;
    baseVersion: CoreWorkflowVersionDTO;
  }): Promise<SavedWorkflowVersion> {
    const { workspaceId, authContext } = context;

    const coreWorkflowVersionId =
      baseVersion.status === CoreWorkflowVersionStatus.DRAFT
        ? await this.writeDraft({
            workspaceId,
            coreWorkflowVersionId: baseVersion.id,
            content,
          })
        : await this.createDraft({
            workspaceId,
            coreWorkflowId,
            baseVersion,
            content,
          });

    if (isDefined(name)) {
      await this.coreWorkflowMutationService.updateWorkflow({
        workspaceId,
        authContext,
        coreWorkflowId,
        name,
      });
    }

    const coreWorkflow = await this.coreWorkflowListService.findOneById({
      workspaceId,
      callerApplication: undefined,
      coreWorkflowId,
    });

    return {
      coreWorkflowId,
      coreWorkflowVersionId,
      name: coreWorkflow?.name ?? name ?? '',
    };
  }

  private async writeDraft({
    workspaceId,
    coreWorkflowVersionId,
    content,
  }: {
    workspaceId: string;
    coreWorkflowVersionId: string;
    content: WorkflowContent;
  }): Promise<string> {
    const { coreWorkflowVersion } =
      await this.coreWorkflowVersionWriteService.getValidatedDraftCoreWorkflowVersion(
        { workspaceId, coreWorkflowVersionId },
      );

    await this.coreWorkflowVersionWriteService.writeContent({
      workspaceId,
      coreWorkflowVersionId,
      expectedVersion: coreWorkflowVersion,
      trigger: content.trigger,
      steps: content.steps,
    });

    return coreWorkflowVersionId;
  }

  private async createDraft({
    workspaceId,
    coreWorkflowId,
    baseVersion,
    content,
  }: {
    workspaceId: string;
    coreWorkflowId: string;
    baseVersion: CoreWorkflowVersionDTO;
    content: WorkflowContent;
  }): Promise<string> {
    const draft =
      await this.coreWorkflowVersionMutationService.createDraftFromCoreWorkflowVersion(
        {
          workspaceId,
          coreWorkflowId,
          coreWorkflowVersionIdToCopy: baseVersion.id,
        },
      );

    return this.writeDraft({
      workspaceId,
      coreWorkflowVersionId: draft.id,
      content,
    });
  }

  private async checkAndActivate({
    context,
    savedVersion,
    shouldActivate,
  }: {
    context: WorkflowToolContext;
    savedVersion: SavedWorkflowVersion;
    shouldActivate: boolean;
  }): Promise<ToolOutput> {
    const { workspaceId } = context;
    const { coreWorkflowVersionId, name } = savedVersion;

    const validationReport = buildWorkflowValidationReport(
      await this.coreWorkflowLifecycleService.validateCoreWorkflowVersion({
        workspaceId,
        coreWorkflowVersionId,
      }),
    );
    const { issues, warnings } = validationReport;

    const savedContent =
      await this.coreWorkflowVersionListService.findOneByCoreWorkflowVersionId({
        workspaceId,
        callerApplication: undefined,
        coreWorkflowVersionId,
      });

    if (!isDefined(savedContent)) {
      throw new WorkflowVersionStepException(
        `Saved workflow version ${coreWorkflowVersionId} not found`,
        WorkflowVersionStepExceptionCode.NOT_FOUND,
      );
    }

    const result = {
      ...savedVersion,
      status: CoreWorkflowVersionStatus.DRAFT,
      stepIds: (savedContent.steps ?? []).map((step) => step.id),
      ...validationReport,
      outputSchemas: await this.buildOutputSchemas({
        context,
        trigger: savedContent.trigger,
        steps: savedContent.steps ?? [],
      }),
    };

    if (!shouldActivate) {
      return {
        success: true,
        message: `Saved the draft of workflow "${name}". ${describeWorkflowValidationReport(validationReport)}`,
        result,
      };
    }

    if (issues.length > 0) {
      return {
        success: false,
        error: `${issues.length} validation issue(s)`,
        message: `Saved the draft of workflow "${name}" but did not activate it: fix its ${issues.length} issue(s) and save it again with activate: true.`,
        result,
      };
    }

    try {
      await this.coreWorkflowLifecycleService.activateCoreWorkflowVersion({
        workspaceId,
        coreWorkflowVersionId,
      });
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: `Saved the draft of workflow "${name}" but could not activate it: ${error.message}. Do not create it again: fix it with save_workflow and coreWorkflowId ${savedVersion.coreWorkflowId}.`,
        result,
      };
    }

    return {
      success: true,
      message:
        warnings.length === 0
          ? `Saved and activated workflow "${name}"`
          : `Saved and activated workflow "${name}" with ${warnings.length} warning(s): fix those that are not intended.`,
      result: { ...result, status: CoreWorkflowVersionStatus.ACTIVE },
    };
  }

  private async buildOutputSchemas({
    context,
    trigger,
    steps,
  }: {
    context: WorkflowToolContext;
    trigger: WorkflowTrigger | null;
    steps: WorkflowAction[];
  }): Promise<Record<string, unknown>> {
    const [triggerOutputSchema, { steps: stepsWithOutputSchemas }] =
      await Promise.all([
        isDefined(trigger)
          ? this.workflowSchemaService.computeStepOutputSchemaIfObjectExists({
              step: trigger,
              workspaceId: context.workspaceId,
              workflowVersionContent: { trigger, steps },
            })
          : undefined,
        this.workflowSchemaService.fillNonPersistedOutputSchemas({
          trigger: null,
          steps,
          workspaceId: context.workspaceId,
        }),
      ]);

    return Object.fromEntries([
      ...(isDefined(triggerOutputSchema)
        ? [[TRIGGER_STEP_ID, triggerOutputSchema]]
        : []),
      ...stepsWithOutputSchemas.map((step) => [
        step.id,
        step.settings.outputSchema,
      ]),
    ]);
  }
}

const assembleContent = (parameters: SaveWorkflowInput): WorkflowContent => {
  const { trigger, steps } = assembleWorkflowVersionContent({
    trigger: parameters.trigger as WorkflowTrigger,
    steps: parameters.steps as WorkflowAction[],
    edges: (parameters.edges ?? []) as WorkflowVersionEdge[],
  });

  return {
    trigger: trigger ?? (parameters.trigger as WorkflowTrigger),
    steps: steps ?? [],
  };
};

// Assembling clears positions so new steps get laid out; existing steps keep where the user put them
const keepExistingPositions = ({
  content,
  baseVersion,
}: {
  content: WorkflowContent;
  baseVersion: CoreWorkflowVersionDTO | undefined;
}): WorkflowContent => {
  const positionsByStepId = new Map(
    (baseVersion?.steps ?? []).map((step) => [step.id, step.position]),
  );

  return {
    trigger: {
      ...content.trigger,
      position: baseVersion?.trigger?.position,
    },
    steps: content.steps.map((step) => ({
      ...step,
      position: positionsByStepId.get(step.id),
    })),
  };
};

const findReusedAgentId = (step: WorkflowAction): string | undefined =>
  step.type === WorkflowActionType.AI_AGENT &&
  !isWorkflowAiAgentGenerateStep(step.settings.input) &&
  isNonEmptyString(step.settings.input.agentId)
    ? step.settings.input.agentId
    : undefined;
