import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { findDispatchableWorkflowTriggers } from 'src/modules/workflow/workflow-trigger/utils/find-dispatchable-workflow-triggers.util';

const WORKFLOW = {
  id: 'workflow-id',
  universalIdentifier: 'workflow-universal-identifier',
} as FlatWorkflow;

const ACTIVE_VERSION = {
  id: 'workflow-version-id',
  universalIdentifier: 'workflow-version-universal-identifier',
  coreWorkflowId: 'workflow-id',
  status: WorkflowVersionStatus.ACTIVE,
} as FlatWorkflowVersion;

const buildFlatTrigger = (overrides: Partial<FlatTrigger> = {}) =>
  ({
    universalIdentifier: 'trigger-universal-identifier',
    applicationId: 'application-id',
    type: 'CRON',
    settings: { pattern: '0 9 * * 1' },
    universalSettings: { pattern: '0 9 * * 1' },
    isActive: true,
    logicFunctionId: null,
    agentId: null,
    workflowId: 'workflow-id',
    targetSettings: {
      workflowVersionUniversalIdentifier:
        'workflow-version-universal-identifier',
    },
    ...overrides,
  }) as FlatTrigger;

const buildFlatEntityMaps = <
  TFlatEntity extends FlatWorkflow | FlatWorkflowVersion,
>(
  flatEntities: TFlatEntity[],
) =>
  ({
    byUniversalIdentifier: Object.fromEntries(
      flatEntities.map((flatEntity) => [
        flatEntity.universalIdentifier,
        flatEntity,
      ]),
    ),
    universalIdentifierById: Object.fromEntries(
      flatEntities.map((flatEntity) => [
        flatEntity.id,
        flatEntity.universalIdentifier,
      ]),
    ),
  }) as FlatEntityMaps<TFlatEntity>;

const findTriggers = ({
  flatTrigger = buildFlatTrigger(),
  workflows = [WORKFLOW],
  workflowVersions = [ACTIVE_VERSION],
}: {
  flatTrigger?: FlatTrigger;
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
          logicFunctionId: 'logic-function-id',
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
