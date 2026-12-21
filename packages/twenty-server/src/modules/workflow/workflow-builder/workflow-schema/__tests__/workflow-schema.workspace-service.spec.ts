import { type WorkflowActionTriggerSettings } from 'twenty-shared/application';
import { WorkflowActionType } from 'twenty-shared/workflow';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { WorkflowMetadataReadService } from 'src/modules/workflow/common/workspace-services/workflow-metadata-read.workspace-service';
import { WorkflowSchemaWorkspaceService } from 'src/modules/workflow/workflow-builder/workflow-schema/workflow-schema.workspace-service';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const WORKSPACE_ID = 'workspace-id';
const AGENT_ID = 'agent-id';
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '00000000-0000-4000-8000-000000000002';

describe('WorkflowSchemaWorkspaceService', () => {
  it('computes an AI agent step output schema from the overridden response format', async () => {
    const flatAgentMaps = addFlatEntityToFlatEntityMapsOrThrow({
      flatEntity: {
        id: AGENT_ID,
        universalIdentifier: AGENT_ID,
        workspaceId: WORKSPACE_ID,
        responseFormat: { type: 'text' },
        isActive: true,
        deletedAt: null,
        overrides: {
          [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: {
            responseFormat: {
              type: 'json',
              schema: {
                type: 'object',
                properties: { summary: { type: 'string' } },
              },
            },
          },
        },
      } as never,
      flatEntityMaps: createEmptyFlatEntityMaps(),
    });
    const flatEntityMapsCacheService = {
      getOrRecomputeManyOrAllFlatEntityMaps: jest
        .fn()
        .mockResolvedValue({ flatAgentMaps }),
    };
    const service = new WorkflowSchemaWorkspaceService(
      {} as never,
      flatEntityMapsCacheService as never,
    );

    const outputSchema = await service.computeStepOutputSchema({
      step: {
        type: WorkflowActionType.AI_AGENT,
        settings: { input: { agentId: AGENT_ID } },
      } as never,
      workspaceId: WORKSPACE_ID,
    });

    expect(outputSchema).toEqual({
      summary: expect.objectContaining({ isLeaf: true, type: 'string' }),
    });
  });

  it('computes no output schema for a trigger on an object that does not exist', async () => {
    const flatEntityMapsCacheService = {
      getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
        flatObjectMetadataMaps: createEmptyFlatEntityMaps(),
        flatFieldMetadataMaps: createEmptyFlatEntityMaps(),
      }),
    };
    const service = new WorkflowSchemaWorkspaceService(
      new WorkflowMetadataReadService(flatEntityMapsCacheService as never),
      flatEntityMapsCacheService as never,
    );

    const outputSchema = await service.computeStepOutputSchemaIfObjectExists({
      step: {
        name: 'Event',
        type: WorkflowTriggerType.DATABASE_EVENT,
        settings: { eventName: 'nope.created', outputSchema: {} },
      },
      workspaceId: WORKSPACE_ID,
    });

    expect(outputSchema).toBeUndefined();
  });

  describe('enrichOutputSchema on a logic function step', () => {
    const LOGIC_FUNCTION_ID = 'logic-function-id';
    const TEST_RUN_OUTPUT_SCHEMA = {
      fromTestRun: {
        isLeaf: true as const,
        type: 'string' as const,
        label: 'fromTestRun',
        value: 'sample',
      },
    };

    const buildService = (
      workflowActionTriggerSettings: Pick<
        WorkflowActionTriggerSettings,
        'outputSchema'
      >,
    ) => {
      const flatLogicFunctionMaps = addFlatEntityToFlatEntityMapsOrThrow({
        flatEntity: {
          id: LOGIC_FUNCTION_ID,
          universalIdentifier: LOGIC_FUNCTION_ID,
          workspaceId: WORKSPACE_ID,
          workflowActionTriggerSettings,
        } as never,
        flatEntityMaps: createEmptyFlatEntityMaps(),
      });

      return new WorkflowSchemaWorkspaceService(
        {} as never,
        {
          getOrRecomputeManyOrAllFlatEntityMaps: jest
            .fn()
            .mockResolvedValue({ flatLogicFunctionMaps }),
        } as never,
      );
    };

    const logicFunctionStep = {
      type: WorkflowActionType.LOGIC_FUNCTION,
      settings: {
        input: { logicFunctionId: LOGIC_FUNCTION_ID, logicFunctionInput: {} },
        outputSchema: TEST_RUN_OUTPUT_SCHEMA,
      },
    } as never;

    it('replaces the persisted output schema with the declared one', async () => {
      const service = buildService({
        outputSchema: [
          { type: 'object', properties: { messageId: { type: 'string' } } },
        ],
      });

      const enrichedStep = await service.enrichOutputSchema({
        step: logicFunctionStep,
        workspaceId: WORKSPACE_ID,
      });

      expect(Object.keys(enrichedStep.settings.outputSchema)).toEqual([
        'messageId',
      ]);
    });

    it('keeps the persisted output schema when nothing usable is declared', async () => {
      const service = buildService({ outputSchema: [{ type: 'string' }] });

      const enrichedStep = await service.enrichOutputSchema({
        step: logicFunctionStep,
        workspaceId: WORKSPACE_ID,
      });

      expect(enrichedStep.settings.outputSchema).toEqual(
        TEST_RUN_OUTPUT_SCHEMA,
      );
    });
  });
});
