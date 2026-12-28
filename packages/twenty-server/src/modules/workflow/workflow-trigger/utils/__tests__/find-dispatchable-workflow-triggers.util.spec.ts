import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { findDispatchableWorkflowTriggers } from 'src/modules/workflow/workflow-trigger/utils/find-dispatchable-workflow-triggers.util';

type FlatTriggerToDispatch = NonNullable<
  Parameters<
    typeof findDispatchableWorkflowTriggers
  >[0]['flatTriggerMaps']['byUniversalIdentifier'][string]
>;

const CREATED_AT = '2026-01-01T00:00:00.000Z';

const WORKFLOW: FlatWorkflow = {
  id: 'workflow-id',
  universalIdentifier: 'workflow-universal-identifier',
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'application-universal-identifier',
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

const ACTIVE_VERSION: FlatWorkflowVersion = {
  id: 'workflow-version-id',
  universalIdentifier: 'workflow-version-universal-identifier',
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'application-universal-identifier',
  isSystemSideEffect: false,
  workflowId: null,
  coreWorkflowId: 'workflow-id',
  coreWorkflowUniversalIdentifier: 'workflow-universal-identifier',
  status: WorkflowVersionStatus.ACTIVE,
  steps: null,
  triggers: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

const buildFlatTrigger = (
  overrides: Partial<FlatTriggerToDispatch> = {},
): FlatTriggerToDispatch => ({
  universalIdentifier: 'trigger-universal-identifier',
  applicationId: 'application-id',
  type: 'CRON',
  settings: { pattern: '0 9 * * 1' },
  universalSettings: { pattern: '0 9 * * 1' },
  isActive: true,
  workflowId: 'workflow-id',
  targetSettings: {
    workflowVersionUniversalIdentifier: 'workflow-version-universal-identifier',
  },
  ...overrides,
});

const buildFlatEntityMaps = <
  TFlatEntity extends FlatWorkflow | FlatWorkflowVersion,
>(
  flatEntities: TFlatEntity[],
) =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

const findTriggers = ({
  flatTrigger = buildFlatTrigger(),
  workflows = [WORKFLOW],
  workflowVersions = [ACTIVE_VERSION],
}: {
  flatTrigger?: FlatTriggerToDispatch;
  workflows?: FlatWorkflow[];
  workflowVersions?: FlatWorkflowVersion[];
} = {}) =>
  findDispatchableWorkflowTriggers({
    flatTriggerMaps: {
      byUniversalIdentifier: {
        [flatTrigger.universalIdentifier]: flatTrigger,
      },
    },
    flatWorkflowMaps: buildFlatEntityMaps(workflows),
    flatWorkflowVersionMaps: buildFlatEntityMaps(workflowVersions),
  });

describe('findDispatchableWorkflowTriggers', () => {
  it('should target the workflow of a row with the version the row was written for', () => {
    expect(findTriggers()).toEqual([
      {
        universalIdentifier: 'trigger-universal-identifier',
        applicationId: 'application-id',
        target: {
          type: 'WORKFLOW',
          workflowId: 'workflow-id',
          coreWorkflowVersionId: 'workflow-version-id',
        },
        type: 'CRON',
        settings: { pattern: '0 9 * * 1' },
      },
    ]);
  });

  it.each([
    ['is paused', { flatTrigger: buildFlatTrigger({ isActive: false }) }],
    [
      'targets a logic function',
      {
        flatTrigger: buildFlatTrigger({
          workflowId: null,
          targetSettings: null,
        }),
      },
    ],
    [
      'names no version',
      { flatTrigger: buildFlatTrigger({ targetSettings: null }) },
    ],
    ['has lost its workflow', { workflows: [] }],
    ['has lost its version', { workflowVersions: [] }],
    [
      'names a version that is no longer active',
      {
        workflowVersions: [
          { ...ACTIVE_VERSION, status: WorkflowVersionStatus.DEACTIVATED },
        ],
      },
    ],
    [
      'names a draft',
      {
        workflowVersions: [
          { ...ACTIVE_VERSION, status: WorkflowVersionStatus.DRAFT },
        ],
      },
    ],
    [
      'names the version of another workflow',
      {
        workflowVersions: [
          { ...ACTIVE_VERSION, coreWorkflowId: 'other-workflow-id' },
        ],
      },
    ],
  ])('should not dispatch a row that %s', (_caseName, args) => {
    expect(findTriggers(args)).toEqual([]);
  });
});
