import { COMPANION_TRIGGER_DEFAULT_PROPERTIES } from 'src/engine/metadata-modules/flat-trigger/constants/companion-trigger-default-properties.constant';
import { getWorkflowTriggerUniversalIdentifier } from 'twenty-shared/application';

import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { buildWorkflowTriggerSideEffects } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/build-workflow-trigger-side-effects.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { type UniversalFlatWorkflow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow.type';
import {
  type MetadataSideEffectResult,
  type MetadataSideEffectWarning,
} from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-result.type';

const APPLICATION = '11111111-1111-4111-8111-111111111111';
const WORKFLOW = '22222222-2222-4222-8222-222222222222';
const FIRST_VERSION = '33333333-3333-4333-8333-333333333333';
const SECOND_VERSION = '44444444-4444-4444-8444-444444444444';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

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

const buildStoredTrigger = ({ pattern = '0 9 * * 1' } = {}): FlatTrigger => ({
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
  ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
  targetSettings: null,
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

const buildWithUpdatedVersions = ({
  updatedVersions,
  storedVersions,
  storedTriggers,
}: {
  updatedVersions: FlatWorkflowVersion[];
  storedVersions: FlatWorkflowVersion[];
  storedTriggers?: FlatTrigger[];
}) =>
  buildWorkflowTriggerSideEffects({
    workflowUniversalIdentifier: WORKFLOW,
    allFlatEntityOperationRecordByMetadataName: {
      workflowVersion: {
        ...EMPTY_OPERATIONS,
        flatEntityToUpdate: Object.fromEntries(
          updatedVersions.map((updatedVersion) => [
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
  });

const UNPUBLISHED_SCHEDULE_WARNING: MetadataSideEffectWarning = {
  metadataName: 'workflowVersion',
  universalIdentifier: FIRST_VERSION,
  message: `Trigger of workflow ${WORKFLOW} is not published as a row (INVALID_CRON_SCHEDULE): The schedule of the trigger is not valid.`,
};

const triggerOperations = (result: MetadataSideEffectResult) => {
  if (result.status !== 'success') {
    throw new Error('Expected a successful side effect');
  }

  return result.operations.trigger;
};

describe('buildWorkflowTriggerSideEffects', () => {
  describe('when versions are updated', () => {
    it('should publish the trigger of a version that gets activated', () => {
      expect(
        triggerOperations(
          buildWithUpdatedVersions({
            updatedVersions: [buildVersion()],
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
            targetSettings: null,
          },
        },
        flatEntityToUpdate: {},
        flatEntityToDelete: {},
      });
    });

    it('should remove the trigger of a version that gets deactivated', () => {
      expect(
        triggerOperations(
          buildWithUpdatedVersions({
            updatedVersions: [
              buildVersion({ status: WorkflowVersionStatus.DEACTIVATED }),
            ],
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

    it('should update the row to the trigger of the version that replaces the active one', () => {
      expect(
        triggerOperations(
          buildWithUpdatedVersions({
            updatedVersions: [
              buildVersion({ status: WorkflowVersionStatus.DEACTIVATED }),
              buildVersion({
                universalIdentifier: SECOND_VERSION,
                pattern: '0 10 * * 1',
              }),
            ],
            storedVersions: [
              buildVersion(),
              buildVersion({
                universalIdentifier: SECOND_VERSION,
                status: WorkflowVersionStatus.DRAFT,
                pattern: '0 10 * * 1',
              }),
            ],
            storedTriggers: [buildStoredTrigger()],
          }),
        ),
      ).toMatchObject({
        flatEntityToCreate: {},
        flatEntityToUpdate: {
          [CRON_IDENTIFIER]: {
            universalSettings: { pattern: '0 10 * * 1' },
          },
        },
        flatEntityToDelete: {},
      });
    });

    it('should let a version activate with a trigger that cannot be published, without a row and with a warning', () => {
      expect(
        buildWithUpdatedVersions({
          updatedVersions: [buildVersion({ pattern: 'every monday' })],
          storedVersions: [
            buildVersion({
              status: WorkflowVersionStatus.DRAFT,
              pattern: 'every monday',
            }),
          ],
        }),
      ).toEqual({ status: 'noop', warnings: [UNPUBLISHED_SCHEDULE_WARNING] });
    });

    it('should remove the row when the version that replaces the active one cannot be published', () => {
      const result = buildWithUpdatedVersions({
        updatedVersions: [
          buildVersion({ status: WorkflowVersionStatus.ARCHIVED }),
          buildVersion({
            universalIdentifier: SECOND_VERSION,
            pattern: 'every monday',
          }),
        ],
        storedVersions: [
          buildVersion(),
          buildVersion({
            universalIdentifier: SECOND_VERSION,
            status: WorkflowVersionStatus.DRAFT,
            pattern: 'every monday',
          }),
        ],
        storedTriggers: [buildStoredTrigger()],
      });

      expect(triggerOperations(result)).toMatchObject({
        flatEntityToCreate: {},
        flatEntityToUpdate: {},
        flatEntityToDelete: { [CRON_IDENTIFIER]: {} },
      });
      expect(result).toMatchObject({
        warnings: [
          {
            ...UNPUBLISHED_SCHEDULE_WARNING,
            universalIdentifier: SECOND_VERSION,
          },
        ],
      });
    });

    it('should remove the row of an active version whose trigger changes to one that cannot be published', () => {
      const result = buildWithUpdatedVersions({
        updatedVersions: [buildVersion({ pattern: 'every monday' })],
        storedVersions: [buildVersion()],
        storedTriggers: [buildStoredTrigger()],
      });

      expect(triggerOperations(result)?.flatEntityToDelete).toHaveProperty(
        CRON_IDENTIFIER,
      );
      expect(result).toMatchObject({
        warnings: [UNPUBLISHED_SCHEDULE_WARNING],
      });
    });
  });

  describe('when versions are created or deleted', () => {
    it('should publish the trigger of a version created active', () => {
      const version = buildVersion();

      expect(
        triggerOperations(
          buildWorkflowTriggerSideEffects({
            workflowUniversalIdentifier: WORKFLOW,
            allFlatEntityOperationRecordByMetadataName: {
              workflowVersion: {
                ...EMPTY_OPERATIONS,
                flatEntityToCreate: { [FIRST_VERSION]: version },
              },
            },
            relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
          }),
        )?.flatEntityToCreate,
      ).toHaveProperty(CRON_IDENTIFIER);
    });

    it('should keep the row of a version that was already active when another version is created', () => {
      const draft = buildVersion({
        universalIdentifier: SECOND_VERSION,
        status: WorkflowVersionStatus.DRAFT,
      });

      expect(
        buildWorkflowTriggerSideEffects({
          workflowUniversalIdentifier: WORKFLOW,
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
        }),
      ).toEqual({ status: 'noop' });
    });

    it('should let a version be created active with a trigger that cannot be published, with a warning', () => {
      const version = buildVersion({ pattern: 'every monday' });

      expect(
        buildWorkflowTriggerSideEffects({
          workflowUniversalIdentifier: WORKFLOW,
          allFlatEntityOperationRecordByMetadataName: {
            workflowVersion: {
              ...EMPTY_OPERATIONS,
              flatEntityToCreate: { [FIRST_VERSION]: version },
            },
          },
          relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
        }),
      ).toEqual({ status: 'noop', warnings: [UNPUBLISHED_SCHEDULE_WARNING] });
    });

    it('should remove the row of an active version that gets deleted', () => {
      const version = buildVersion();

      expect(
        triggerOperations(
          buildWorkflowTriggerSideEffects({
            workflowUniversalIdentifier: WORKFLOW,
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
          }),
        )?.flatEntityToDelete,
      ).toHaveProperty(CRON_IDENTIFIER);
    });
  });

  describe('when the workflow is created or deleted', () => {
    it('should publish the trigger of the version an application workflow carries', () => {
      const workflow: UniversalFlatWorkflow = {
        ...STORED_WORKFLOW,
        flatUniversalWorkflowVersion: buildVersion(),
      };

      expect(
        triggerOperations(
          buildWorkflowTriggerSideEffects({
            workflowUniversalIdentifier: WORKFLOW,
            managedUniversalFlatWorkflowVersion:
              workflow.flatUniversalWorkflowVersion,
            allFlatEntityOperationRecordByMetadataName: {
              workflow: {
                ...EMPTY_OPERATIONS,
                flatEntityToCreate: { [WORKFLOW]: workflow },
              },
            },
            relatedFlatEntityMaps: createEmptyAllFlatEntityMaps(),
          }),
        )?.flatEntityToCreate,
      ).toHaveProperty(CRON_IDENTIFIER);
    });

    it('should do nothing for a workflow without an active version nor a row', () => {
      expect(
        buildWorkflowTriggerSideEffects({
          workflowUniversalIdentifier: WORKFLOW,
          allFlatEntityOperationRecordByMetadataName: {},
          relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
        }),
      ).toEqual({ status: 'noop' });
    });

    it('should remove the rows of a deleted workflow, whose versions are deleted by another side effect', () => {
      expect(
        triggerOperations(
          buildWorkflowTriggerSideEffects({
            workflowUniversalIdentifier: WORKFLOW,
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
          }),
        )?.flatEntityToDelete,
      ).toHaveProperty(CRON_IDENTIFIER);
    });
  });
});
