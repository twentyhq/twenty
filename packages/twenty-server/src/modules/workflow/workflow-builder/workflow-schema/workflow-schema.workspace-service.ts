import { computeAiAgentOutputSchema } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/compute-ai-agent-output-schema.util';
import { WAIT_FOR_EVENT_NAME_PATTERN } from 'src/modules/workflow/workflow-executor/workflow-actions/wait-for-event/constants/wait-for-event-name-pattern.constant';
import { Injectable, Logger } from '@nestjs/common';

import { isString } from '@sniptt/guards';
import {
  getOutputSchemaFromValue,
  getDeclaredOutputSchema,
} from 'twenty-shared/logic-function';
import { isDefined, isEmptyObject, isValidVariable } from 'twenty-shared/utils';
import {
  BaseOutputSchemaV2,
  buildAppEventTriggerOutputSchema,
  buildManualTriggerMetadataNode,
  BulkRecordsAvailability,
  extractRawVariableNamePart,
  getCurrentItemSchemaFromFlattenedArrayOutputSchema,
  GlobalAvailability,
  isBaseOutputSchemaV2,
  isFlattenedArrayOutputSchema,
  isOutputSchemaPersisted,
  navigateOutputSchemaProperty,
  SingleRecordAvailability,
  TRIGGER_STEP_ID,
  WORKFLOW_TRIGGER_METADATA_KEY,
  WORKFLOW_TRIGGER_PAYLOAD_KEY,
  WORKFLOW_TRIGGER_RECORD_LABEL,
  WORKFLOW_TRIGGER_RECORDS_LABEL,
  workflowActionSchema,
  WorkflowActionType,
  workflowTriggerSchema,
} from 'twenty-shared/workflow';

import { type DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { checkStringIsDatabaseEventAction } from 'src/engine/workspace-event-emitter/utils/check-string-is-database-event-action';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { generateFakeValue } from 'src/engine/utils/generate-fake-value';
import {
  WorkflowCommonException,
  WorkflowCommonExceptionCode,
} from 'src/modules/workflow/common/exceptions/workflow-common.exception';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { DEFAULT_ITERATOR_CURRENT_ITEM } from 'src/modules/workflow/workflow-builder/workflow-schema/constants/default-iterator-current-item.const';
import {
  Leaf,
  Node,
  type OutputSchema,
} from 'src/modules/workflow/workflow-builder/workflow-schema/types/output-schema.type';
import { extractPropertyPathFromVariable } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/extract-property-path-from-variable';
import { generateFakeArrayItem } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/generate-fake-array-item';
import { generateFakeFormResponse } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/generate-fake-form-response';
import { generateFakeObjectRecord } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/generate-fake-object-record';
import { generateFakeObjectRecordEvent } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/generate-fake-object-record-event';
import { inferArrayItemSchema } from 'src/modules/workflow/workflow-builder/workflow-schema/utils/infer-array-item-schema';
import { type FormFieldMetadata } from 'src/modules/workflow/workflow-executor/workflow-actions/form/types/workflow-form-action-settings.type';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  WorkflowTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

type WorkflowVersionContent = {
  trigger: WorkflowTrigger | null;
  steps: WorkflowAction[] | null;
};

type ComputeStepOutputSchemaArgs = {
  step: WorkflowTrigger | WorkflowAction;
  workspaceId: string;
  workflowVersionContent?: WorkflowVersionContent;
};

@Injectable()
export class WorkflowSchemaWorkspaceService {
  private readonly logger = new Logger(WorkflowSchemaWorkspaceService.name);

  constructor(
    private readonly workflowMetadataReadService: WorkflowMetadataReadService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  async computeStepOutputSchema({
    step,
    workspaceId,
    workflowVersionContent,
  }: ComputeStepOutputSchemaArgs): Promise<OutputSchema> {
    const stepType = step.type;

    switch (stepType) {
      case WorkflowTriggerType.DATABASE_EVENT: {
        return this.computeDatabaseEventTriggerOutputSchema({
          eventName: step.settings.eventName,
          workspaceId,
        });
      }
      case WorkflowTriggerType.MANUAL: {
        const { availability } = step.settings;

        if (isDefined(availability)) {
          return this.computeTriggerOutputSchemaFromAvailability({
            availability,
            workspaceId,
          });
        }

        return {};
      }
      case WorkflowTriggerType.CRON: {
        return {};
      }
      case WorkflowTriggerType.APP_EVENT: {
        return this.computeAppEventTriggerOutputSchema({
          eventUniversalIdentifier: step.settings.eventUniversalIdentifier,
          workspaceId,
        });
      }
      case WorkflowActionType.SEND_EMAIL: {
        return this.computeSendEmailActionOutputSchema();
      }
      case WorkflowActionType.CREATE_RECORD:
      case WorkflowActionType.UPDATE_RECORD:
      case WorkflowActionType.DELETE_RECORD:
      case WorkflowActionType.UPSERT_RECORD:
      case WorkflowActionType.PICK_RECORD:
        return this.computeRecordOutputSchema({
          objectType: step.settings.input.objectName,
          workspaceId,
        });
      case WorkflowActionType.FIND_RECORDS:
        return this.computeFindRecordsOutputSchema({
          objectType: step.settings.input.objectName,
          workspaceId,
        });
      case WorkflowActionType.FORM:
        return this.computeFormActionOutputSchema({
          formFieldMetadataItems: step.settings.input,
          workspaceId,
        });
      case WorkflowActionType.WAIT_FOR_EVENT:
        return this.computeWaitForEventOutputSchema({
          eventName: step.settings.input?.eventName,
          workspaceId,
        });
      case WorkflowActionType.ITERATOR: {
        const items = step.settings.input.items;

        return {
          currentItem: await this.computeLoopCurrentItemOutputSchema({
            items,
            workspaceId,
            workflowVersionContent,
          }),
          currentItemIndex: {
            label: 'Current Item Index',
            isLeaf: true,
            type: 'number',
            value: generateFakeValue('number'),
          },
          hasProcessedAllItems: {
            label: 'Has Processed All Items',
            isLeaf: true,
            type: 'boolean',
            value: false,
          },
        };
      }
      case WorkflowActionType.AI_AGENT: {
        if (isDefined(step.settings.input.responseFormat)) {
          return computeAiAgentOutputSchema(step.settings.input.responseFormat);
        }

        return this.computeAiAgentActionOutputSchema({
          agentId: step.settings.input.agentId,
          workspaceId,
        });
      }
      case WorkflowTriggerType.WEBHOOK:
      case WorkflowActionType.CODE:
      case WorkflowActionType.HTTP_REQUEST:
      case WorkflowActionType.MCP_TOOL: {
        const expectedOutputSchema =
          'expectedOutputSchema' in step.settings
            ? step.settings.expectedOutputSchema
            : undefined;

        return this.computeOutputSchemaFromExpectedSample(expectedOutputSchema);
      }
      case WorkflowActionType.LOGIC_FUNCTION: {
        return this.computeLogicFunctionOutputSchema({
          logicFunctionId: step.settings.input.logicFunctionId,
          expectedOutputSchema: step.settings.expectedOutputSchema,
          workspaceId,
        });
      }
      default:
        return {};
    }
  }

  async computeStepOutputSchemaIfObjectExists(
    args: ComputeStepOutputSchemaArgs,
  ): Promise<OutputSchema | undefined> {
    try {
      return await this.computeStepOutputSchema(args);
    } catch (error) {
      if (
        error instanceof WorkflowCommonException &&
        error.code === WorkflowCommonExceptionCode.OBJECT_METADATA_NOT_FOUND
      ) {
        return undefined;
      }

      throw error;
    }
  }

  async enrichOutputSchema({
    step,
    workspaceId,
    workflowVersionContent,
  }: {
    step: WorkflowAction;
    workspaceId: string;
    workflowVersionContent?: WorkflowVersionContent;
  }): Promise<WorkflowAction> {
    if (step.type === WorkflowActionType.LOGIC_FUNCTION) {
      const declaredOutputSchema =
        await this.getLogicFunctionDeclaredOutputSchema({
          logicFunctionId: step.settings.input.logicFunctionId,
          workspaceId,
        });

      // Without a declaration, outputSchema comes from test runs and must be kept
      return isDefined(declaredOutputSchema)
        ? {
            ...step,
            settings: { ...step.settings, outputSchema: declaredOutputSchema },
          }
        : step;
    }

    const BACKEND_ENRICHED_TYPES = [
      WorkflowActionType.ITERATOR,
      WorkflowActionType.AI_AGENT,
    ];

    if (!BACKEND_ENRICHED_TYPES.includes(step.type)) {
      return step;
    }

    const result = { ...step };
    const outputSchema = await this.computeStepOutputSchema({
      step,
      workspaceId,
      workflowVersionContent,
    });

    result.settings = {
      ...result.settings,
      outputSchema: outputSchema || {},
    };

    return result;
  }

  async enrichStepsOutputSchema({
    trigger,
    steps,
    workspaceId,
  }: {
    trigger: WorkflowTrigger | null;
    steps: WorkflowAction[] | null;
    workspaceId: string;
  }): Promise<WorkflowAction[] | null> {
    if (!isDefined(steps)) {
      return null;
    }

    return Promise.all(
      steps.map((step) =>
        this.enrichOutputSchema({
          step,
          workspaceId,
          workflowVersionContent: { trigger, steps },
        }),
      ),
    );
  }

  async fillNonPersistedOutputSchemas({
    trigger,
    steps,
    workspaceId,
  }: {
    trigger: WorkflowTrigger | null | undefined;
    steps: WorkflowAction[];
    workspaceId: string;
  }): Promise<{
    trigger: WorkflowTrigger | null | undefined;
    steps: WorkflowAction[];
  }> {
    const [filledTrigger, filledSteps] = await Promise.all([
      isDefined(trigger)
        ? this.fillTriggerOutputSchema({ trigger, workspaceId })
        : trigger,
      Promise.all(
        steps.map((step) => this.fillStepOutputSchema({ step, workspaceId })),
      ),
    ]);

    return { trigger: filledTrigger, steps: filledSteps };
  }

  private async fillTriggerOutputSchema({
    trigger,
    workspaceId,
  }: {
    trigger: WorkflowTrigger;
    workspaceId: string;
  }): Promise<WorkflowTrigger> {
    const outputSchema = workflowTriggerSchema.safeParse(trigger).success
      ? await this.computeNonPersistedOutputSchema({
          step: trigger,
          workspaceId,
        })
      : undefined;

    if (!isDefined(outputSchema)) {
      return trigger;
    }

    const result = { ...trigger };

    result.settings = { ...result.settings, outputSchema };

    return result;
  }

  private async fillStepOutputSchema({
    step,
    workspaceId,
  }: {
    step: WorkflowAction;
    workspaceId: string;
  }): Promise<WorkflowAction> {
    const outputSchema = workflowActionSchema.safeParse(step).success
      ? await this.computeNonPersistedOutputSchema({ step, workspaceId })
      : undefined;

    if (!isDefined(outputSchema)) {
      return step;
    }

    const result = { ...step };

    result.settings = { ...result.settings, outputSchema };

    return result;
  }

  private async computeNonPersistedOutputSchema({
    step,
    workspaceId,
  }: {
    step: WorkflowTrigger | WorkflowAction;
    workspaceId: string;
  }): Promise<OutputSchema | undefined> {
    if (isOutputSchemaPersisted(step.type)) {
      return undefined;
    }

    const outputSchema = await this.computeStepOutputSchemaIfObjectExists({
      step,
      workspaceId,
    });

    return isEmptyObject(outputSchema) ? undefined : outputSchema;
  }

  private computeOutputSchemaFromExpectedSample(
    expectedOutputSchema: object | undefined,
  ): OutputSchema {
    if (
      isDefined(expectedOutputSchema) &&
      Object.keys(expectedOutputSchema).length > 0
    ) {
      return getOutputSchemaFromValue(expectedOutputSchema);
    }

    return {};
  }

  private getOutputSchemaWithExpectedFallback(settings: {
    outputSchema?: OutputSchema;
    expectedOutputSchema?: object;
  }): BaseOutputSchemaV2 {
    const outputSchema = settings.outputSchema;

    if (isBaseOutputSchemaV2(outputSchema)) {
      return outputSchema;
    }

    const expectedOutputSchema = this.computeOutputSchemaFromExpectedSample(
      settings.expectedOutputSchema,
    );

    return isBaseOutputSchemaV2(expectedOutputSchema)
      ? expectedOutputSchema
      : {};
  }

  private async computeLogicFunctionOutputSchema({
    logicFunctionId,
    expectedOutputSchema,
    workspaceId,
  }: {
    logicFunctionId: string;
    expectedOutputSchema: object | undefined;
    workspaceId: string;
  }): Promise<OutputSchema> {
    const declaredOutputSchema =
      await this.getLogicFunctionDeclaredOutputSchema({
        logicFunctionId,
        workspaceId,
      });

    if (isDefined(declaredOutputSchema)) {
      return declaredOutputSchema;
    }

    return this.computeOutputSchemaFromExpectedSample(expectedOutputSchema);
  }

  private async computeAppEventTriggerOutputSchema({
    eventUniversalIdentifier,
    workspaceId,
  }: {
    eventUniversalIdentifier: string;
    workspaceId: string;
  }): Promise<OutputSchema> {
    const { flatEventMetadataMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatEventMetadataMaps'],
        },
      );

    const flatEventMetadata = findFlatEntityByUniversalIdentifier({
      flatEntityMaps: flatEventMetadataMaps,
      universalIdentifier: eventUniversalIdentifier,
    });

    if (!isDefined(flatEventMetadata)) {
      return {};
    }

    return buildAppEventTriggerOutputSchema(flatEventMetadata);
  }

  private async getLogicFunctionDeclaredOutputSchema({
    logicFunctionId,
    workspaceId,
  }: {
    logicFunctionId: string;
    workspaceId: string;
  }): Promise<BaseOutputSchemaV2 | undefined> {
    if (!isDefined(logicFunctionId)) {
      return undefined;
    }

    const { flatLogicFunctionMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatLogicFunctionMaps'],
        },
      );

    const flatLogicFunction = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: logicFunctionId,
      flatEntityMaps: flatLogicFunctionMaps,
    });

    return getDeclaredOutputSchema(
      flatLogicFunction?.workflowActionTriggerSettings?.outputSchema,
    );
  }

  private async computeDatabaseEventTriggerOutputSchema({
    eventName,
    workspaceId,
  }: {
    eventName: string;
    workspaceId: string;
  }): Promise<OutputSchema> {
    const [nameSingular, action] = eventName.split('.');

    if (!checkStringIsDatabaseEventAction(action)) {
      return {};
    }

    const objectMetadataInfo =
      await this.workflowMetadataReadService.getObjectMetadataInfo(
        nameSingular,
        workspaceId,
      );

    return generateFakeObjectRecordEvent(
      objectMetadataInfo,
      action as DatabaseEventAction,
    );
  }

  private async computeFindRecordsOutputSchema({
    objectType,
    workspaceId,
  }: {
    objectType: string;
    workspaceId: string;
  }): Promise<OutputSchema> {
    const recordOutputSchema = await this.computeRecordOutputSchema({
      objectType,
      workspaceId,
    });

    const objectMetadataInfo =
      await this.workflowMetadataReadService.getObjectMetadataInfo(
        objectType,
        workspaceId,
      );

    const first: Node = {
      isLeaf: false,
      label: `First ${objectMetadataInfo.flatObjectMetadata.labelSingular ?? 'Record'}`,
      icon: 'IconAlpha',
      type: 'object',
      value: recordOutputSchema,
    };

    const all: Leaf = {
      isLeaf: true,
      label: `All ${objectMetadataInfo.flatObjectMetadata.labelPlural ?? 'Records'}`,
      type: 'array',
      icon: 'IconListDetails',
      value: 'Returns an array of records',
      objectMetadataId: objectMetadataInfo.flatObjectMetadata.id,
    };

    const totalCount: Leaf = {
      isLeaf: true,
      label: 'Total Count',
      icon: 'IconSum',
      type: 'number',
      value: 'Count of matching records',
    };

    return { first, all, totalCount } satisfies OutputSchema;
  }

  private async computeRecordOutputSchema({
    objectType,
    workspaceId,
  }: {
    objectType: string;
    workspaceId: string;
  }): Promise<OutputSchema> {
    const objectMetadataInfo =
      await this.workflowMetadataReadService.getObjectMetadataInfo(
        objectType,
        workspaceId,
      );

    return generateFakeObjectRecord({ objectMetadataInfo });
  }

  private async computeWaitForEventOutputSchema({
    eventName,
    workspaceId,
  }: {
    eventName: string | undefined;
    workspaceId: string;
  }): Promise<OutputSchema> {
    // a step being configured has no output to describe yet, like on the front
    if (!isDefined(eventName) || !WAIT_FOR_EVENT_NAME_PATTERN.test(eventName)) {
      return {};
    }

    const [objectType, action] = eventName.split('.');

    const objectMetadataInfo =
      await this.workflowMetadataReadService.getObjectMetadataInfo(
        objectType,
        workspaceId,
      );

    const recordLabel =
      objectMetadataInfo.flatObjectMetadata.labelSingular ?? 'Record';

    const record: Node = {
      isLeaf: false,
      label: recordLabel,
      icon: 'IconAlpha',
      type: 'object',
      value: generateFakeObjectRecord({ objectMetadataInfo }),
    };

    const recordId: Leaf = {
      isLeaf: true,
      label: 'Record ID',
      icon: 'IconId',
      type: 'string',
      value: generateFakeValue('string'),
    };

    const hasTimedOut: Leaf = {
      isLeaf: true,
      label: 'Has Timed Out',
      icon: 'IconClockX',
      type: 'boolean',
      value: false,
    };

    if (action !== 'updated' && action !== 'upserted') {
      return { record, recordId, hasTimedOut } satisfies OutputSchema;
    }

    const before: Node = {
      isLeaf: false,
      label: `${recordLabel} Before Update`,
      icon: 'IconHistory',
      type: 'object',
      value: generateFakeObjectRecord({ objectMetadataInfo }),
    };

    const updatedFields: Leaf = {
      isLeaf: true,
      label: 'Updated Fields',
      icon: 'IconListDetails',
      type: 'array',
      value: ['name'],
    };

    return {
      record,
      recordId,
      before,
      updatedFields,
      hasTimedOut,
    } satisfies OutputSchema;
  }

  private computeSendEmailActionOutputSchema(): OutputSchema {
    return {
      success: { isLeaf: true, type: 'boolean', value: true },
      headerMessageId: {
        isLeaf: true,
        type: 'string',
        label: 'Message-ID header',
        value: '<message-id@mail.example.com>',
      },
      messageId: {
        isLeaf: true,
        type: 'string',
        label: 'Message record ID',
        value: '',
      },
      messageThreadId: {
        isLeaf: true,
        type: 'string',
        label: 'Message thread ID',
        value: '',
      },
    };
  }

  private async computeAiAgentActionOutputSchema({
    agentId,
    workspaceId,
  }: {
    agentId?: string;
    workspaceId: string;
  }): Promise<OutputSchema> {
    if (!isDefined(agentId)) {
      return computeAiAgentOutputSchema();
    }

    const { flatAgentMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: ['flatAgentMaps'],
        },
      );

    const flatAgent = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: agentId,
      flatEntityMaps: flatAgentMaps,
    });

    if (!isDefined(flatAgent)) {
      return computeAiAgentOutputSchema();
    }

    return computeAiAgentOutputSchema(
      resolveEffectiveAgent(flatAgent).responseFormat,
    );
  }

  private async computeFormActionOutputSchema({
    formFieldMetadataItems,
    workspaceId,
  }: {
    formFieldMetadataItems: FormFieldMetadata[];
    workspaceId: string;
  }): Promise<OutputSchema> {
    const {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      objectIdByNameSingular,
    } = await this.workflowMetadataReadService.getFlatEntityMaps(workspaceId);

    return generateFakeFormResponse({
      formFieldMetadataItems,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      objectIdByNameSingular,
    });
  }

  private async computeTriggerOutputSchemaFromAvailability({
    availability,
    workspaceId,
  }: {
    availability:
      | GlobalAvailability
      | SingleRecordAvailability
      | BulkRecordsAvailability;
    workspaceId: string;
  }): Promise<OutputSchema> {
    if (availability.type === 'GLOBAL') {
      return {
        [WORKFLOW_TRIGGER_METADATA_KEY]: buildManualTriggerMetadataNode(),
      };
    }

    if (availability.type === 'SINGLE_RECORD') {
      const recordOutputSchema = await this.computeRecordOutputSchema({
        objectType: availability.objectNameSingular,
        workspaceId,
      });

      const payload: Node = {
        isLeaf: false,
        type: 'object',
        label: WORKFLOW_TRIGGER_RECORD_LABEL,
        value: recordOutputSchema,
      };

      return {
        [WORKFLOW_TRIGGER_PAYLOAD_KEY]: payload,
        [WORKFLOW_TRIGGER_METADATA_KEY]: buildManualTriggerMetadataNode(),
      };
    }

    if (availability.type === 'BULK_RECORDS') {
      const objectMetadataInfo =
        await this.workflowMetadataReadService.getObjectMetadataInfo(
          availability.objectNameSingular,
          workspaceId,
        );

      const payload: Node = {
        isLeaf: false,
        type: 'object',
        label: WORKFLOW_TRIGGER_RECORDS_LABEL,
        value: {
          [objectMetadataInfo.flatObjectMetadata.namePlural]: {
            label: objectMetadataInfo.flatObjectMetadata.labelPlural,
            isLeaf: true,
            type: 'array',
            value:
              'Array of ' + objectMetadataInfo.flatObjectMetadata.labelPlural,
            objectMetadataId: objectMetadataInfo.flatObjectMetadata.id,
          },
        },
      };

      return {
        [WORKFLOW_TRIGGER_PAYLOAD_KEY]: payload,
        [WORKFLOW_TRIGGER_METADATA_KEY]: buildManualTriggerMetadataNode(),
      };
    }

    return {};
  }

  private async computeLoopCurrentItemOutputSchema({
    items,
    workspaceId,
    workflowVersionContent,
  }: {
    items: string | undefined | unknown[];
    workspaceId: string;
    workflowVersionContent?: WorkflowVersionContent;
  }): Promise<Leaf | Node> {
    if (!isDefined(items)) {
      return DEFAULT_ITERATOR_CURRENT_ITEM;
    }

    if (isString(items) && isValidVariable(items)) {
      // runs on every content write, so a source that no longer resolves (e.g. a deleted object) must not block saving
      try {
        return await this.computeIteratorCurrentItemFromVariable({
          items,
          workspaceId,
          workflowVersionContent,
        });
      } catch {
        return DEFAULT_ITERATOR_CURRENT_ITEM;
      }
    }

    return generateFakeArrayItem({ items });
  }

  private async computeIteratorCurrentItemFromVariable({
    items,
    workspaceId,
    workflowVersionContent,
  }: {
    items: string;
    workspaceId: string;
    workflowVersionContent?: WorkflowVersionContent;
  }): Promise<Leaf | Node> {
    if (!isDefined(workflowVersionContent)) {
      return DEFAULT_ITERATOR_CURRENT_ITEM;
    }

    const workflowVersion = workflowVersionContent;

    const stepId = extractRawVariableNamePart({
      rawVariableName: items,
      part: 'stepId',
    });

    if (stepId === TRIGGER_STEP_ID) {
      const trigger = workflowVersion.trigger;

      if (!isDefined(trigger)) {
        return DEFAULT_ITERATOR_CURRENT_ITEM;
      }

      switch (trigger.type) {
        case WorkflowTriggerType.MANUAL: {
          if (trigger.settings.availability?.type === 'BULK_RECORDS') {
            const objectMetadataInfo =
              await this.workflowMetadataReadService.getObjectMetadataInfo(
                trigger.settings.availability.objectNameSingular,
                workspaceId,
              );

            return {
              label:
                'Current Item (' +
                objectMetadataInfo.flatObjectMetadata.labelSingular +
                ')',
              isLeaf: false,
              type: 'object',
              value: await this.computeRecordOutputSchema({
                objectType: trigger.settings.availability.objectNameSingular,
                workspaceId,
              }),
            };
          }

          return DEFAULT_ITERATOR_CURRENT_ITEM;
        }
        case WorkflowTriggerType.WEBHOOK: {
          const propertyPath = extractPropertyPathFromVariable(items);
          const schemaNode = navigateOutputSchemaProperty({
            schema: trigger.settings.outputSchema as BaseOutputSchemaV2,
            propertyPath,
          });

          if (!isDefined(schemaNode)) {
            return DEFAULT_ITERATOR_CURRENT_ITEM;
          }

          return inferArrayItemSchema({ schemaNode });
        }
        default: {
          return DEFAULT_ITERATOR_CURRENT_ITEM;
        }
      }
    }

    const step = workflowVersion.steps?.find((step) => step.id === stepId);

    if (!isDefined(step)) {
      return DEFAULT_ITERATOR_CURRENT_ITEM;
    }

    switch (step.type) {
      case WorkflowActionType.FIND_RECORDS: {
        const objectMetadataInfo =
          await this.workflowMetadataReadService.getObjectMetadataInfo(
            step.settings.input.objectName,
            workspaceId,
          );

        return {
          label:
            'Current Item (' +
            objectMetadataInfo.flatObjectMetadata.labelSingular +
            ')',
          isLeaf: false,
          type: 'object',
          value: await this.computeRecordOutputSchema({
            objectType: step.settings.input.objectName,
            workspaceId,
          }),
        };
      }
      case WorkflowActionType.CODE:
      case WorkflowActionType.HTTP_REQUEST:
      case WorkflowActionType.LOGIC_FUNCTION:
      case WorkflowActionType.MCP_TOOL: {
        const propertyPath = extractPropertyPathFromVariable(items);
        const outputSchema = this.getOutputSchemaWithExpectedFallback(
          step.settings,
        );

        const variableTargetsWholeStepOutput = propertyPath.length === 0;

        if (variableTargetsWholeStepOutput) {
          if (!isFlattenedArrayOutputSchema(outputSchema)) {
            return DEFAULT_ITERATOR_CURRENT_ITEM;
          }

          return (
            getCurrentItemSchemaFromFlattenedArrayOutputSchema({
              schema: outputSchema,
            }) ?? DEFAULT_ITERATOR_CURRENT_ITEM
          );
        }

        const schemaNode = navigateOutputSchemaProperty({
          schema: outputSchema,
          propertyPath,
        });

        if (!isDefined(schemaNode)) {
          return DEFAULT_ITERATOR_CURRENT_ITEM;
        }

        return inferArrayItemSchema({ schemaNode });
      }
      default: {
        return DEFAULT_ITERATOR_CURRENT_ITEM;
      }
    }
  }
}
