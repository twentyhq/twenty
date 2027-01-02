import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  getDeclaredOutputSchema,
  SEED_WORKFLOW_ACTION_TRIGGER_SETTINGS,
} from 'twenty-shared/logic-function';
import {
  FieldMetadataType,
  StepLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';
import {
  EMPTY_EMAIL_DOCUMENT,
  isDefined,
  isPlainObject,
  isValidUuid,
} from 'twenty-shared/utils';
import {
  WORKFLOW_ACTION_FEATURE_FLAGS,
  WORKFLOW_AI_AGENT_GENERATE_STEP_DEFAULT_NAME,
  WorkflowActionType,
  getDefaultMcpToolInputFromJsonSchema,
  getFunctionInputFromInputSchema,
  workflowMcpToolActionSettingsSchema,
} from 'twenty-shared/workflow';
import { v4 } from 'uuid';

import { getFlatFieldsFromFlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/utils/get-flat-fields-for-flat-object-metadata.util';
import { getLogicFunctionSeedSourceCodeOrThrow } from 'src/engine/core-modules/logic-function/logic-function-resource/utils/get-logic-function-seed-source-code-or-throw.util';
import { FindRecordsService } from 'src/engine/core-modules/record-crud/services/find-records.service';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { CoreWorkflowTriggerService } from 'src/engine/core-modules/workflow/services/core-workflow-trigger.service';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatLogicFunctionOrThrow } from 'src/engine/metadata-modules/logic-function/utils/find-flat-logic-function-or-throw.util';
import { ObjectMetadataEntity } from 'src/engine/metadata-modules/object-metadata/object-metadata.entity';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import {
  WorkflowVersionStepException,
  WorkflowVersionStepExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-version-step.exception';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { type OutputSchema } from 'src/modules/workflow/workflow-builder/workflow-schema/types/output-schema.type';
import { WorkflowAiAgentStepAgentService } from 'src/modules/workflow/workflow-builder/workflow-version-step/services/workflow-ai-agent-step-agent.service';
import { type WorkflowExecutionContext } from 'src/modules/workflow/workflow-executor/types/workflow-execution-context.type';
import {
  type WorkflowAction,
  type WorkflowEmptyAction,
  type WorkflowFormAction,
} from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
// A duplicate has no edge to be placed from, so a manual layout keeps it next to its source
const DUPLICATED_STEP_POSITION_OFFSET = 50;

const BASE_STEP_DEFINITION = {
  outputSchema: {},
  errorHandlingOptions: {
    continueOnFailure: {
      value: false,
    },
    retryOnFailure: {
      value: 0,
    },
  },
};

type StepDefinition<TAction extends WorkflowAction = WorkflowAction> =
  TAction extends WorkflowAction
    ? Pick<TAction, 'name' | 'type'> &
        Partial<Pick<TAction, 'valid'>> &
        Pick<TAction['settings'], 'input'> &
        Partial<Pick<TAction['settings'], 'outputSchema'>> & {
          expectedOutputSchema?: Record<string, never>;
        }
    : never;

const buildEmptyStep = ({
  nextStepIds,
}: Pick<WorkflowEmptyAction, 'nextStepIds'> = {}): WorkflowEmptyAction => ({
  id: v4(),
  name: 'Add an Action',
  type: WorkflowActionType.EMPTY,
  valid: true,
  nextStepIds,
  settings: { ...BASE_STEP_DEFINITION, input: {} },
});

@Injectable()
export class WorkflowVersionStepOperationsWorkspaceService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectWorkspaceScopedRepository(ObjectMetadataEntity)
    private readonly objectMetadataRepository: WorkspaceScopedRepository<ObjectMetadataEntity>,
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
    private readonly coreWorkflowTriggerService: CoreWorkflowTriggerService,
    private readonly findRecordsService: FindRecordsService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly workflowAiAgentStepAgentService: WorkflowAiAgentStepAgentService,
  ) {}

  private async findDefaultObjectName(
    workspaceId: string,
  ): Promise<string | undefined> {
    const objectMetadata = await this.objectMetadataRepository.findOne(
      workspaceId,
      { where: { isActive: true, isSystem: false } },
    );

    return objectMetadata?.nameSingular;
  }

  async runStepCreationSideEffectsAndBuildStep({
    type,
    workspaceId,
    position,
    id,
    defaultSettings,
  }: {
    type: WorkflowAction['type'];
    workspaceId: string;
    position?: WorkflowAction['position'];
    id?: string;
    defaultSettings?: Record<string, unknown>;
  }): Promise<{
    builtStep: WorkflowAction;
    additionalCreatedSteps?: WorkflowAction[];
  }> {
    await this.assertActionTypeEnabled({ type, workspaceId });

    const stepId = id || v4();

    const {
      name,
      type: stepType,
      valid = false,
      additionalCreatedSteps,
      ...settings
    } = await this.buildStepDefinition({
      type,
      stepId,
      workspaceId,
      defaultSettings,
    });

    return {
      builtStep: {
        id: stepId,
        position,
        valid,
        nextStepIds: [],
        name,
        type: stepType,
        settings: { ...BASE_STEP_DEFINITION, ...settings },
      } as WorkflowAction,
      additionalCreatedSteps,
    };
  }

  private async buildStepDefinition({
    type,
    stepId,
    workspaceId,
    defaultSettings,
  }: {
    type: WorkflowAction['type'];
    stepId: string;
    workspaceId: string;
    defaultSettings?: Record<string, unknown>;
  }): Promise<
    StepDefinition & { additionalCreatedSteps?: WorkflowEmptyAction[] }
  > {
    switch (type) {
      case WorkflowActionType.CODE: {
        const defaultInput = defaultSettings?.input as
          | { code?: string; logicFunctionInput?: Record<string, unknown> }
          | undefined;

        return {
          name: 'Code - Logic Function',
          type: WorkflowActionType.CODE,
          expectedOutputSchema: {},
          input: isString(defaultInput?.code)
            ? {
                code: defaultInput.code,
                logicFunctionInput: defaultInput.logicFunctionInput ?? {},
              }
            : {
                code: await getLogicFunctionSeedSourceCodeOrThrow(),
                logicFunctionInput:
                  defaultInput?.logicFunctionInput ??
                  getFunctionInputFromInputSchema(
                    SEED_WORKFLOW_ACTION_TRIGGER_SETTINGS.inputSchema ?? [],
                  )[0] ??
                  {},
              },
        };
      }
      case WorkflowActionType.LOGIC_FUNCTION: {
        const defaultInput = defaultSettings?.input as
          | {
              logicFunctionId?: string;
              logicFunctionInput?: Record<string, unknown>;
            }
          | undefined;
        const logicFunctionId = defaultInput?.logicFunctionId;

        if (!isDefined(logicFunctionId)) {
          throw new WorkflowVersionStepException(
            'Logic function ID is required for LOGIC_FUNCTION step',
            WorkflowVersionStepExceptionCode.INVALID_REQUEST,
          );
        }

        const { flatLogicFunctionMaps } =
          await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
            {
              workspaceId,
              flatMapsKeys: ['flatLogicFunctionMaps'],
            },
          );

        const flatLogicFunction = findFlatLogicFunctionOrThrow({
          id: logicFunctionId,
          flatLogicFunctionMaps,
        });

        const initialOutputSchema: OutputSchema =
          getDeclaredOutputSchema(
            flatLogicFunction.workflowActionTriggerSettings?.outputSchema,
          ) ?? {};

        return {
          name:
            flatLogicFunction.workflowActionTriggerSettings?.label ??
            flatLogicFunction.name,
          type: WorkflowActionType.LOGIC_FUNCTION,
          outputSchema: initialOutputSchema,
          expectedOutputSchema: {},
          input: {
            logicFunctionId,
            logicFunctionInput:
              defaultInput?.logicFunctionInput ??
              (isDefined(
                flatLogicFunction.workflowActionTriggerSettings?.inputSchema,
              )
                ? (getFunctionInputFromInputSchema(
                    flatLogicFunction.workflowActionTriggerSettings.inputSchema,
                  )[0] ?? {})
                : {}),
          },
        };
      }
      case WorkflowActionType.MCP_TOOL: {
        const defaultInput = workflowMcpToolActionSettingsSchema.shape.input
          .partial({ toolInput: true })
          .safeParse(defaultSettings?.input);

        if (!defaultInput.success) {
          throw new WorkflowVersionStepException(
            'MCP server ID and tool name are required for MCP_TOOL step',
            WorkflowVersionStepExceptionCode.INVALID_REQUEST,
          );
        }

        const { mcpServerId, toolName, toolInput } = defaultInput.data;

        const { flatMcpServerMaps } =
          await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
            { workspaceId, flatMapsKeys: ['flatMcpServerMaps'] },
          );
        const flatMcpServer = findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: mcpServerId,
          flatEntityMaps: flatMcpServerMaps,
        });
        const tool = flatMcpServer?.tools.find(
          (candidate) => candidate.name === toolName,
        );

        if (!isDefined(flatMcpServer) || !isDefined(tool)) {
          throw new WorkflowVersionStepException(
            `MCP server ${mcpServerId} has no tool named ${toolName}`,
            WorkflowVersionStepExceptionCode.INVALID_REQUEST,
          );
        }

        return {
          name: tool.annotations?.title ?? tool.name,
          type: WorkflowActionType.MCP_TOOL,
          expectedOutputSchema: {},
          input: {
            mcpServerId,
            toolName,
            toolInput:
              toolInput ??
              getDefaultMcpToolInputFromJsonSchema(tool.inputSchema),
          },
        };
      }
      case WorkflowActionType.SEND_EMAIL:
      case WorkflowActionType.DRAFT_EMAIL: {
        return {
          name:
            type === WorkflowActionType.SEND_EMAIL
              ? 'Send Email'
              : 'Draft Email',
          type,
          input: {
            connectedAccountId: '',
            recipients: {
              to: '',
              cc: '',
              bcc: '',
            },
            subject: '',
            body: JSON.stringify(EMPTY_EMAIL_DOCUMENT),
          },
        };
      }
      case WorkflowActionType.SEND_CHAT_MESSAGE: {
        return {
          name: 'Send to Inbox',
          type: WorkflowActionType.SEND_CHAT_MESSAGE,
          input: {
            workspaceMemberId: '',
            title: '',
            text: '',
          },
        };
      }
      case WorkflowActionType.CREATE_CALENDAR_EVENT: {
        return {
          name: 'Create Calendar Event',
          type: WorkflowActionType.CREATE_CALENDAR_EVENT,
          input: {
            connectedAccountId: '',
            title: '',
            description: '',
            location: '',
            startsAt: '',
            endsAt: '',
            isFullDay: false,
            timeZone: '',
            attendees: '',
            sendInvitations: false,
            addConferencing: false,
          },
        };
      }
      case WorkflowActionType.CREATE_RECORD: {
        return {
          name: 'Create Record',
          type: WorkflowActionType.CREATE_RECORD,
          input: {
            objectName: (await this.findDefaultObjectName(workspaceId)) ?? '',
            objectRecord: {},
          },
        };
      }
      case WorkflowActionType.UPDATE_RECORD: {
        return {
          name: 'Update Record',
          type: WorkflowActionType.UPDATE_RECORD,
          input: {
            objectName: (await this.findDefaultObjectName(workspaceId)) ?? '',
            objectRecord: {},
            objectRecordId: '',
            fieldsToUpdate: [],
          },
        };
      }
      case WorkflowActionType.DELETE_RECORD: {
        return {
          name: 'Delete Record',
          type: WorkflowActionType.DELETE_RECORD,
          input: {
            objectName: (await this.findDefaultObjectName(workspaceId)) ?? '',
            objectRecordId: '',
          },
        };
      }
      case WorkflowActionType.UPSERT_RECORD: {
        return {
          name: 'Create or Update Record',
          type: WorkflowActionType.UPSERT_RECORD,
          input: {
            objectName: (await this.findDefaultObjectName(workspaceId)) ?? '',
            objectRecord: {},
          },
        };
      }
      case WorkflowActionType.FIND_RECORDS: {
        return {
          name: 'Search Records',
          type: WorkflowActionType.FIND_RECORDS,
          input: {
            objectName: (await this.findDefaultObjectName(workspaceId)) ?? '',
            limit: 1,
            offset: 0,
          },
        };
      }
      case WorkflowActionType.PICK_RECORD: {
        return {
          name: 'Pick Record',
          type: WorkflowActionType.PICK_RECORD,
          input: {
            objectName: (await this.findDefaultObjectName(workspaceId)) ?? '',
            strategy: 'RANDOM',
            recordIds: [],
          },
        };
      }
      case WorkflowActionType.FORM: {
        return {
          name: 'Form',
          type: WorkflowActionType.FORM,
          input: [],
        };
      }
      case WorkflowActionType.FILTER: {
        return {
          name: 'Filter',
          type: WorkflowActionType.FILTER,
          input: {
            stepFilterGroups: [],
            stepFilters: [],
          },
        };
      }
      case WorkflowActionType.HTTP_REQUEST: {
        return {
          name: 'HTTP Request',
          type: WorkflowActionType.HTTP_REQUEST,
          expectedOutputSchema: {},
          input: {
            url: '',
            method: 'GET',
            headers: {},
            body: {},
          },
        };
      }
      case WorkflowActionType.AI_AGENT: {
        const defaultAgentInput = defaultSettings?.input;
        const defaultAgentId = isPlainObject(defaultAgentInput)
          ? defaultAgentInput.agentId
          : undefined;
        // the prompt is the user's own text, so switching an AI step's kind or agent keeps it
        const defaultPrompt =
          isPlainObject(defaultAgentInput) && isString(defaultAgentInput.prompt)
            ? defaultAgentInput.prompt
            : '';

        if (isNonEmptyString(defaultAgentId)) {
          const agent =
            await this.workflowAiAgentStepAgentService.findAgentRunnableByNewStepOrThrow(
              { agentId: defaultAgentId, workspaceId },
            );

          return {
            name: agent.label,
            type: WorkflowActionType.AI_AGENT,
            input: {
              agentId: agent.id,
              prompt: defaultPrompt,
            },
          };
        }

        return {
          name: WORKFLOW_AI_AGENT_GENERATE_STEP_DEFAULT_NAME,
          type: WorkflowActionType.AI_AGENT,
          input: {
            instructions: '',
            prompt: defaultPrompt,
          },
        };
      }
      case WorkflowActionType.CLASSIFY: {
        return {
          name: 'Classify',
          type: WorkflowActionType.CLASSIFY,
          input: {
            state: '',
            questions: [
              {
                id: v4(),
                name: '',
                type: 'choice',
                instructions: '',
                criteria: [
                  {
                    id: v4(),
                    name: 'Lawyer',
                    description: 'Advises clients on legal matters',
                  },
                ],
              },
            ],
          },
        };
      }
      case WorkflowActionType.ITERATOR: {
        const emptyNodeStep = buildEmptyStep({ nextStepIds: [stepId] });

        return {
          name: 'Iterator',
          type: WorkflowActionType.ITERATOR,
          input: {
            items: [],
            initialLoopStepIds: [emptyNodeStep.id],
            shouldContinueOnIterationFailure: true,
          },
          additionalCreatedSteps: [emptyNodeStep],
        };
      }
      case WorkflowActionType.IF_ELSE: {
        const ifEmptyNode = buildEmptyStep();
        const elseEmptyNode = buildEmptyStep();
        const ifFilterGroupId = v4();

        return {
          name: 'If/Else',
          type: WorkflowActionType.IF_ELSE,
          input: {
            stepFilterGroups: [
              {
                id: ifFilterGroupId,
                logicalOperator: StepLogicalOperator.AND,
              },
            ],
            stepFilters: [
              {
                id: v4(),
                type: 'unknown',
                stepOutputKey: '',
                operand: ViewFilterOperand.IS,
                value: '',
                stepFilterGroupId: ifFilterGroupId,
                positionInStepFilterGroup: 0,
              },
            ],
            branches: [
              {
                id: v4(),
                filterGroupId: ifFilterGroupId,
                nextStepIds: [ifEmptyNode.id],
              },
              { id: v4(), nextStepIds: [elseEmptyNode.id] },
            ],
          },
          additionalCreatedSteps: [ifEmptyNode, elseEmptyNode],
        };
      }
      case WorkflowActionType.DELAY: {
        return {
          name: 'Delay',
          type: WorkflowActionType.DELAY,
          input: {
            delayType: 'DURATION',
            duration: {
              days: 0,
              hours: 0,
              minutes: 0,
              seconds: 0,
            },
          },
        };
      }
      case WorkflowActionType.WAIT_FOR_EVENT: {
        return {
          name: 'Wait for Event',
          type: WorkflowActionType.WAIT_FOR_EVENT,
          input: {
            eventName: `${(await this.findDefaultObjectName(workspaceId)) ?? 'company'}.updated`,
            recordId: null,
            timeout: null,
          },
        };
      }
      case WorkflowActionType.EMPTY: {
        return {
          name: 'Add an Action',
          type: WorkflowActionType.EMPTY,
          valid: true,
          input: {},
        };
      }
      default:
        throw new WorkflowVersionStepException(
          `WorkflowActionType '${type}' unknown`,
          WorkflowVersionStepExceptionCode.INVALID_REQUEST,
        );
    }
  }

  async assertActionTypeEnabled({
    type,
    workspaceId,
  }: {
    type: WorkflowAction['type'];
    workspaceId: string;
  }) {
    const featureFlag = WORKFLOW_ACTION_FEATURE_FLAGS[type];

    if (
      isDefined(featureFlag) &&
      !(await this.featureFlagService.isFeatureEnabled(
        featureFlag,
        workspaceId,
      ))
    ) {
      throw new WorkflowVersionStepException(
        `WorkflowActionType '${type}' is not enabled`,
        WorkflowVersionStepExceptionCode.INVALID_REQUEST,
      );
    }
  }

  async enrichFormStepResponse({
    workspaceId,
    step,
    response,
    recordReadContext,
  }: {
    workspaceId: string;
    step: WorkflowFormAction;
    response: Record<string, unknown>;
    recordReadContext?: Pick<WorkflowExecutionContext, 'authContext'>;
  }) {
    const authContext = buildSystemAuthContext(workspaceId);

    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const responseKeys = Object.keys(response);

      const enrichedResponses = await Promise.all(
        responseKeys.map(async (key) => {
          const value = response[key];

          if (!isDefined(value)) {
            return { key, value };
          }

          const field = step.settings.input.find((field) => field.name === key);
          const recordId = isPlainObject(value) ? value.id : undefined;

          if (
            field?.type === 'RECORD' &&
            field?.settings?.objectName &&
            isString(recordId) &&
            isValidUuid(recordId)
          ) {
            if (isDefined(recordReadContext)) {
              return {
                key,
                value: await this.findSelectedRecordOrThrow({
                  objectName: field.settings.objectName,
                  recordId,
                  recordReadContext,
                }),
              };
            }

            const { flatObjectMetadata, flatFieldMetadataMaps } =
              await this.workflowMetadataReadService.getObjectMetadataInfo(
                field.settings.objectName,
                workspaceId,
              );

            const relationFieldsNames = getFlatFieldsFromFlatObjectMetadata(
              flatObjectMetadata,
              flatFieldMetadataMaps,
            )
              .filter((field) => field.type === FieldMetadataType.RELATION)
              .map((field) => field.name);

            const repository =
              this.workspaceOrmManager.getRepositoryWithoutPermissionChecks(
                field.settings.objectName,
              );

            const record = await repository.findOne({
              where: { id: recordId },
              relations: relationFieldsNames,
            });

            return { key, value: record };
          }
          return { key, value };
        }),
      );

      return enrichedResponses.reduce<Record<string, unknown>>(
        (acc, { key, value }) => {
          acc[key] = value;

          return acc;
        },
        {},
      );
    }, authContext);
  }

  private async findSelectedRecordOrThrow({
    objectName,
    recordId,
    recordReadContext,
  }: {
    objectName: string;
    recordId: string;
    recordReadContext: Pick<WorkflowExecutionContext, 'authContext'>;
  }) {
    const { success, result } = await this.findRecordsService.execute({
      objectName,
      filter: { id: { eq: recordId } },
      limit: 1,
      authContext: recordReadContext.authContext,
      shouldBuildEffectiveSelectFields: false,
    });

    const record = success ? result?.records[0] : undefined;

    if (!isDefined(record)) {
      throw new WorkflowVersionStepException(
        `Record ${recordId} of ${objectName} cannot be read with the permissions of this run`,
        WorkflowVersionStepExceptionCode.INVALID_REQUEST,
        {
          userFriendlyMessage: msg`You cannot select this record in this form.`,
        },
      );
    }

    return record;
  }

  async cloneStep({
    step,
    workspaceId,
  }: {
    step: WorkflowAction;
    workspaceId: string;
  }): Promise<WorkflowAction> {
    await this.assertActionTypeEnabled({ type: step.type, workspaceId });

    switch (step.type) {
      case WorkflowActionType.ITERATOR: {
        return {
          ...step,
          id: v4(),
          nextStepIds: [],
          settings: {
            ...step.settings,
            input: {
              ...step.settings.input,
              initialLoopStepIds: [],
            },
          },
        };
      }
      default: {
        return {
          ...step,
          id: v4(),
          nextStepIds: [],
        };
      }
    }
  }

  markStepAsDuplicate({ step }: { step: WorkflowAction }): WorkflowAction {
    return {
      ...step,
      name: `${step.name} (Duplicate)`,
      position: isDefined(step.position)
        ? {
            x: step.position.x + DUPLICATED_STEP_POSITION_OFFSET,
            y: step.position.y + DUPLICATED_STEP_POSITION_OFFSET,
          }
        : undefined,
    };
  }
}
