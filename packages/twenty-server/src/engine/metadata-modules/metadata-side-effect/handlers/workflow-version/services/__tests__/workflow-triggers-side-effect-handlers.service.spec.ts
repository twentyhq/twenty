import { getWorkflowTriggerUniversalIdentifier } from 'twenty-shared/application';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { WorkflowVersionTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-triggers-on-create-side-effect-handler.service';
import { WorkflowVersionTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-triggers-on-delete-side-effect-handler.service';
import { WorkflowVersionTriggersOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow-version/services/workflow-version-triggers-on-update-side-effect-handler.service';
import { WorkflowTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-triggers-on-create-side-effect-handler.service';
import { WorkflowTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/workflow/services/workflow-triggers-on-delete-side-effect-handler.service';
import { TriggerExceptionCode } from 'src/engine/metadata-modules/trigger/trigger.exception';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { type UniversalFlatWorkflow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow.type';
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

const WORKSPACE = '55555555-5555-4555-8555-555555555555';

const STORED_WORKFLOW: FlatWorkflow = {
  id: WORKFLOW,
  universalIdentifier: WORKFLOW,
  workspaceId: WORKSPACE,
  applicationId: APPLICATION,
  applicationUniversalIdentifier: APPLICATION,
  name: 'Workflow',
  versionDefinitionHash: null,
  workspaceWorkflowId: null,
  lastPublishedCoreWorkflowVersionId: null,
  isPrivate: false,
  isSystem: false,
  createdByUserWorkspaceId: null,
  runAs: null,
  navigationMenuItemIds: [],
  navigationMenuItemUniversalIdentifiers: [],
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

const buildVersion = ({
  universalIdentifier = FIRST_VERSION,
  status = WorkflowVersionStatus.ACTIVE,
  pattern = '0 9 * * 1',
}: {
  universalIdentifier?: string;
  status?: WorkflowVersionStatus;
  pattern?: string;
} = {}): FlatWorkflowVersion => ({
  id: universalIdentifier,
  universalIdentifier,
  workspaceId: WORKSPACE,
  applicationId: APPLICATION,
  applicationUniversalIdentifier: APPLICATION,
  isSystemSideEffect: false,
  workflowId: null,
  coreWorkflowId: WORKFLOW,
  coreWorkflowUniversalIdentifier: WORKFLOW,
  status,
  steps: null,
  triggers: [
    {
      name: 'Schedule',
      type: WorkflowTriggerType.CRON,
      settings: { type: 'CUSTOM', pattern, outputSchema: {} },
    },
  ],
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
});

const buildStoredTrigger = ({
  versionUniversalIdentifier = FIRST_VERSION,
  pattern = '0 9 * * 1',
} = {}): FlatTrigger => ({
  id: CRON_IDENTIFIER,
  universalIdentifier: CRON_IDENTIFIER,
  workspaceId: WORKSPACE,
  applicationId: APPLICATION,
  applicationUniversalIdentifier: APPLICATION,
  type: 'CRON',
  settings: { pattern },
  universalSettings: { pattern },
  isActive: true,
  logicFunctionId: null,
  logicFunctionUniversalIdentifier: null,
  agentId: null,
  agentUniversalIdentifier: null,
  workflowId: WORKFLOW,
  workflowUniversalIdentifier: WORKFLOW,
  targetSettings: {
    workflowVersionUniversalIdentifier: versionUniversalIdentifier,
  },
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
});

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
      },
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

    it('refuses a version activated with a trigger that cannot be published', () => {
      expect(
        updateVersion({
          version: buildVersion({ pattern: 'every monday' }),
          storedVersions: [
            buildVersion({
              status: WorkflowVersionStatus.DRAFT,
              pattern: 'every monday',
            }),
          ],
        }),
      ).toMatchObject({
        status: 'fail',
        type: 'update',
        metadataName: 'workflowVersion',
        flatEntityMinimalInformation: { universalIdentifier: FIRST_VERSION },
        errors: [
          {
            code: TriggerExceptionCode.INVALID_TRIGGER_INPUT,
            message: 'The schedule of the trigger is not valid.',
          },
        ],
      });
    });

    it('refuses an active version whose trigger changes to one that cannot be published', () => {
      expect(
        updateVersion({
          version: buildVersion({ pattern: 'every monday' }),
          storedVersions: [buildVersion()],
          storedTriggers: [buildStoredTrigger()],
        }),
      ).toMatchObject({ status: 'fail', type: 'update' });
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
              },
              relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
              context: CONTEXT,
            },
          ),
        )?.flatEntityToCreate,
      ).toHaveProperty(CRON_IDENTIFIER);
    });

    it('keeps the row of a version that was already active when another version is created', () => {
      const draft = buildVersion({
        universalIdentifier: SECOND_VERSION,
        status: WorkflowVersionStatus.DRAFT,
      });

      expect(
        new WorkflowVersionTriggersOnCreateSideEffectHandlerService().buildSideEffects(
          {
            flatEntity: draft,
            allFlatEntityOperationRecordByMetadataName: {
              workflowVersion: {
                ...EMPTY_OPERATIONS,
                flatEntityToCreate: { [SECOND_VERSION]: draft },
              },
            },
            relatedFlatEntityMaps: buildRelatedFlatEntityMaps({
              storedVersions: [buildVersion({ pattern: 'every monday' })],
              storedTriggers: [buildStoredTrigger()],
            }),
            context: CONTEXT,
          },
        ),
      ).toEqual({ status: 'noop' });
    });

    it('refuses a version created active with a trigger that cannot be published', () => {
      const version = buildVersion({ pattern: 'every monday' });

      expect(
        new WorkflowVersionTriggersOnCreateSideEffectHandlerService().buildSideEffects(
          {
            flatEntity: version,
            allFlatEntityOperationRecordByMetadataName: {
              workflowVersion: {
                ...EMPTY_OPERATIONS,
                flatEntityToCreate: { [FIRST_VERSION]: version },
              },
            },
            relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
            context: CONTEXT,
          },
        ),
      ).toMatchObject({ status: 'fail', type: 'create' });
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
              },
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
      const workflow: UniversalFlatWorkflow = {
        ...STORED_WORKFLOW,
        flatUniversalWorkflowVersion: buildVersion(),
      };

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
              },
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
              },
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
