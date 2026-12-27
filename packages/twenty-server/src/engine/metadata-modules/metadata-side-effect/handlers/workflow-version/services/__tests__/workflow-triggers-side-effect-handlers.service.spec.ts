import { getWorkflowTriggerUniversalIdentifier } from 'twenty-shared/application';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { WorkflowVersionTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-triggers-on-create-side-effect-handler.service';
import { WorkflowVersionTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-triggers-on-delete-side-effect-handler.service';
import { WorkflowVersionTriggersOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-triggers-on-update-side-effect-handler.service';
import { WorkflowTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-triggers-on-create-side-effect-handler.service';
import { WorkflowTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-triggers-on-delete-side-effect-handler.service';
import { type MetadataSideEffectResult } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

const APPLICATION = '11111111-1111-4111-8111-111111111111';
const WORKFLOW = '22222222-2222-4222-8222-222222222222';
const FIRST_VERSION = '33333333-3333-4333-8333-333333333333';
const SECOND_VERSION = '44444444-4444-4444-8444-444444444444';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

const CONTEXT = {
  buildOptions: {
    isSystemBuild: false,
    applicationUniversalIdentifier: APPLICATION,
  },
  workspaceCustomApplicationUniversalIdentifier: APPLICATION,
};

const CRON_IDENTIFIER = getWorkflowTriggerUniversalIdentifier({
  applicationUniversalIdentifier: APPLICATION,
  workflowUniversalIdentifier: WORKFLOW,
  triggerType: 'CRON',
});

const STORED_WORKFLOW = {
  universalIdentifier: WORKFLOW,
  applicationUniversalIdentifier: APPLICATION,
} as FlatWorkflow;

const buildVersion = ({
  universalIdentifier = FIRST_VERSION,
  status = WorkflowVersionStatus.ACTIVE,
  pattern = '0 9 * * 1',
}: {
  universalIdentifier?: string;
  status?: WorkflowVersionStatus;
  pattern?: string;
} = {}) =>
  ({
    universalIdentifier,
    applicationUniversalIdentifier: APPLICATION,
    coreWorkflowUniversalIdentifier: WORKFLOW,
    status,
    triggers: [
      { name: 'Schedule', type: 'CRON', settings: { type: 'CUSTOM', pattern } },
    ],
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  }) as FlatWorkflowVersion;

const buildStoredTrigger = ({
  versionUniversalIdentifier = FIRST_VERSION,
  pattern = '0 9 * * 1',
} = {}) =>
  ({
    universalIdentifier: CRON_IDENTIFIER,
    applicationUniversalIdentifier: APPLICATION,
    type: 'CRON',
    universalSettings: { pattern },
    isActive: true,
    logicFunctionUniversalIdentifier: null,
    agentUniversalIdentifier: null,
    workflowUniversalIdentifier: WORKFLOW,
    targetSettings: {
      workflowVersionUniversalIdentifier: versionUniversalIdentifier,
    },
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  }) as FlatTrigger;

const buildRelatedFlatEntityMaps = ({
  storedVersions = [],
  storedTriggers = [],
}: {
  storedVersions?: FlatWorkflowVersion[];
  storedTriggers?: FlatTrigger[];
}) => {
  const relatedFlatEntityMaps = createEmptyAllFlatEntityMaps();

  relatedFlatEntityMaps.flatWorkflowMaps.byUniversalIdentifier[WORKFLOW] =
    STORED_WORKFLOW;

  for (const storedVersion of storedVersions) {
    relatedFlatEntityMaps.flatWorkflowVersionMaps.byUniversalIdentifier[
      storedVersion.universalIdentifier
    ] = storedVersion;
  }

  for (const storedTrigger of storedTriggers) {
    relatedFlatEntityMaps.flatTriggerMaps.byUniversalIdentifier[
      storedTrigger.universalIdentifier
    ] = storedTrigger;
  }

  return relatedFlatEntityMaps;
};

const EMPTY_OPERATIONS = {
  flatEntityToCreate: {},
  flatEntityToUpdate: {},
  flatEntityToDelete: {},
};

const updateVersion = ({
  version,
  otherUpdatedVersions = [],
  storedVersions,
  storedTriggers,
}: {
  version: FlatWorkflowVersion;
  otherUpdatedVersions?: FlatWorkflowVersion[];
  storedVersions: FlatWorkflowVersion[];
  storedTriggers?: FlatTrigger[];
}) =>
  new WorkflowVersionTriggersOnUpdateSideEffectHandlerService().buildSideEffects(
    {
      flatEntity: version,
      allFlatEntityOperationRecordByMetadataName: {
        workflowVersion: {
          ...EMPTY_OPERATIONS,
          flatEntityToUpdate: Object.fromEntries(
            [version, ...otherUpdatedVersions].map((updatedVersion) => [
              updatedVersion.universalIdentifier,
              updatedVersion,
            ]),
          ),
        },
      } as AllFlatEntityOperationRecordByMetadataName,
      relatedFlatEntityMaps: buildRelatedFlatEntityMaps({
        storedVersions,
        storedTriggers,
      }),
      context: CONTEXT,
    },
  );

const triggerOperations = (result: MetadataSideEffectResult) => {
  if (result.status !== 'success') {
    throw new Error('Expected a successful side effect');
  }

  return result.operations.trigger;
};

describe('workflow trigger side effect handlers', () => {
  describe('on version update', () => {
    it('publishes the trigger of a version that gets activated', () => {
      expect(
        triggerOperations(
          updateVersion({
            version: buildVersion(),
            storedVersions: [
              buildVersion({ status: WorkflowVersionStatus.DRAFT }),
            ],
          }),
        ),
      ).toMatchObject({
        flatEntityToCreate: {
          [CRON_IDENTIFIER]: {
            workflowUniversalIdentifier: WORKFLOW,
            universalSettings: { pattern: '0 9 * * 1' },
            targetSettings: {
              workflowVersionUniversalIdentifier: FIRST_VERSION,
            },
          },
        },
        flatEntityToUpdate: {},
        flatEntityToDelete: {},
      });
    });

    it('removes the trigger of a version that gets deactivated', () => {
      expect(
        triggerOperations(
          updateVersion({
            version: buildVersion({
              status: WorkflowVersionStatus.DEACTIVATED,
            }),
            storedVersions: [buildVersion()],
            storedTriggers: [buildStoredTrigger()],
          }),
        ),
      ).toMatchObject({
        flatEntityToCreate: {},
        flatEntityToUpdate: {},
        flatEntityToDelete: { [CRON_IDENTIFIER]: {} },
      });
    });

    it('moves the row to the version that replaces the active one, whichever of the two is handled', () => {
      const deactivatedVersion = buildVersion({
        status: WorkflowVersionStatus.DEACTIVATED,
      });
      const activatedVersion = buildVersion({
        universalIdentifier: SECOND_VERSION,
        pattern: '0 10 * * 1',
      });
      const stored = {
        storedVersions: [
          buildVersion(),
          buildVersion({
            universalIdentifier: SECOND_VERSION,
            status: WorkflowVersionStatus.DRAFT,
            pattern: '0 10 * * 1',
          }),
        ],
        storedTriggers: [buildStoredTrigger()],
      };
      const expectedOperations = {
        flatEntityToCreate: {},
        flatEntityToUpdate: {
          [CRON_IDENTIFIER]: {
            universalSettings: { pattern: '0 10 * * 1' },
            targetSettings: {
              workflowVersionUniversalIdentifier: SECOND_VERSION,
            },
          },
        },
        flatEntityToDelete: {},
      };

      expect(
        triggerOperations(
          updateVersion({
            version: deactivatedVersion,
            otherUpdatedVersions: [activatedVersion],
            ...stored,
          }),
        ),
      ).toMatchObject(expectedOperations);
      expect(
        triggerOperations(
          updateVersion({
            version: activatedVersion,
            otherUpdatedVersions: [deactivatedVersion],
            ...stored,
          }),
        ),
      ).toMatchObject(expectedOperations);
    });

    it('leaves the row alone when a draft is edited', () => {
      expect(
        updateVersion({
          version: buildVersion({
            universalIdentifier: SECOND_VERSION,
            status: WorkflowVersionStatus.DRAFT,
            pattern: '0 10 * * 1',
          }),
          storedVersions: [
            buildVersion(),
            buildVersion({
              universalIdentifier: SECOND_VERSION,
              status: WorkflowVersionStatus.DRAFT,
            }),
          ],
          // A row the derivation would update: proof that nothing is derived
          storedTriggers: [buildStoredTrigger({ pattern: '0 8 * * 1' })],
        }),
      ).toEqual({ status: 'noop' });
    });

    it('removes the row and says why when the active trigger cannot be published', () => {
      const logger = { warn: jest.fn() };
      const handler =
        new WorkflowVersionTriggersOnUpdateSideEffectHandlerService();
      const version = buildVersion({ pattern: 'every monday' });

      Object.assign(handler, { logger });

      expect(
        triggerOperations(
          handler.buildSideEffects({
            flatEntity: version,
            allFlatEntityOperationRecordByMetadataName: {
              workflowVersion: {
                ...EMPTY_OPERATIONS,
                flatEntityToUpdate: { [FIRST_VERSION]: version },
              },
            } as AllFlatEntityOperationRecordByMetadataName,
            relatedFlatEntityMaps: buildRelatedFlatEntityMaps({
              storedVersions: [buildVersion()],
              storedTriggers: [buildStoredTrigger()],
            }),
            context: CONTEXT,
          }),
        ),
      ).toMatchObject({ flatEntityToDelete: { [CRON_IDENTIFIER]: {} } });
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('INVALID_CRON_SCHEDULE'),
      );
    });
  });

  describe('on version create and delete', () => {
    it('publishes the trigger of a version created active', () => {
      const version = buildVersion();

      expect(
        triggerOperations(
          new WorkflowVersionTriggersOnCreateSideEffectHandlerService().buildSideEffects(
            {
              flatEntity: version,
              allFlatEntityOperationRecordByMetadataName: {
                workflowVersion: {
                  ...EMPTY_OPERATIONS,
                  flatEntityToCreate: { [FIRST_VERSION]: version },
                },
              } as AllFlatEntityOperationRecordByMetadataName,
              relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
              context: CONTEXT,
            },
          ),
        )?.flatEntityToCreate,
      ).toHaveProperty(CRON_IDENTIFIER);
    });

    it('removes the row of an active version that gets deleted', () => {
      const version = buildVersion();

      expect(
        triggerOperations(
          new WorkflowVersionTriggersOnDeleteSideEffectHandlerService().buildSideEffects(
            {
              flatEntity: version,
              allFlatEntityOperationRecordByMetadataName: {
                workflowVersion: {
                  ...EMPTY_OPERATIONS,
                  flatEntityToDelete: { [FIRST_VERSION]: version },
                },
              } as AllFlatEntityOperationRecordByMetadataName,
              relatedFlatEntityMaps: buildRelatedFlatEntityMaps({
                storedVersions: [version],
                storedTriggers: [buildStoredTrigger()],
              }),
              context: CONTEXT,
            },
          ),
        )?.flatEntityToDelete,
      ).toHaveProperty(CRON_IDENTIFIER);
    });
  });

  describe('on workflow create and delete', () => {
    it('publishes the trigger of the version an application workflow carries', () => {
      const workflow = {
        ...STORED_WORKFLOW,
        flatUniversalWorkflowVersion: buildVersion(),
      } as FlatWorkflow;

      expect(
        triggerOperations(
          new WorkflowTriggersOnCreateSideEffectHandlerService().buildSideEffects(
            {
              flatEntity: workflow,
              allFlatEntityOperationRecordByMetadataName: {
                workflow: {
                  ...EMPTY_OPERATIONS,
                  flatEntityToCreate: { [WORKFLOW]: workflow },
                },
              } as AllFlatEntityOperationRecordByMetadataName,
              relatedFlatEntityMaps: createEmptyAllFlatEntityMaps(),
              context: CONTEXT,
            },
          ),
        )?.flatEntityToCreate,
      ).toHaveProperty(CRON_IDENTIFIER);
    });

    it('does nothing for a workflow that carries no version', () => {
      expect(
        new WorkflowTriggersOnCreateSideEffectHandlerService().buildSideEffects(
          {
            flatEntity: STORED_WORKFLOW,
            allFlatEntityOperationRecordByMetadataName: {},
            relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
            context: CONTEXT,
          },
        ),
      ).toEqual({ status: 'noop' });
    });

    it('removes the rows of a deleted workflow, whose versions are deleted by another side effect', () => {
      expect(
        triggerOperations(
          new WorkflowTriggersOnDeleteSideEffectHandlerService().buildSideEffects(
            {
              flatEntity: STORED_WORKFLOW,
              allFlatEntityOperationRecordByMetadataName: {
                workflow: {
                  ...EMPTY_OPERATIONS,
                  flatEntityToDelete: { [WORKFLOW]: STORED_WORKFLOW },
                },
              } as AllFlatEntityOperationRecordByMetadataName,
              relatedFlatEntityMaps: buildRelatedFlatEntityMaps({
                storedVersions: [buildVersion()],
                storedTriggers: [buildStoredTrigger()],
              }),
              context: CONTEXT,
            },
          ),
        )?.flatEntityToDelete,
      ).toHaveProperty(CRON_IDENTIFIER);
    });
  });
});
