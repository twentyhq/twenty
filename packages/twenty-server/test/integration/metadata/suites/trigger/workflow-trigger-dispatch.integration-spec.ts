import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deactivateCoreWorkflowVersion,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionStep,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { findWorkflowRunsByCoreWorkflowId } from 'test/integration/graphql/suites/workflow/utils/find-workflow-runs-by-core-workflow-id.util';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import {
  findTriggerRowsOfWorkflow,
  type TriggerRow,
} from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';
import { setTriggerRowsReconcilesRecorded } from 'test/integration/metadata/suites/trigger/utils/trigger-rows-reconcile-record.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FieldMetadataType } from 'twenty-shared/types';
import { WorkflowActionType } from 'twenty-shared/workflow';
import { v4 as uuidv4 } from 'uuid';

import { ReconcileWorkflowTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798546411695-reconcile-workflow-triggers';
import { type TriggerCronJob } from 'src/engine/core-modules/trigger/crons/trigger-cron.job';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const OBJECT_NAME_SINGULAR = 'workflowDispatchGadget';
const RENAMED_OBJECT_NAME_SINGULAR = 'workflowDispatchWidget';
const STEP_FILTER_GROUP_ID = uuidv4();

const buildTrigger = ({
  type,
  settings,
}: {
  type: string;
  settings: Record<string, unknown>;
}) => ({
  name: 'Trigger',
  type,
  settings: { outputSchema: {}, ...settings },
  nextStepIds: [],
  position: { x: 0, y: 0 },
});

const toComparableRow = ({
  universalIdentifier,
  type,
  settings,
  isActive,
  targetSettings,
}: Pick<
  TriggerRow,
  'universalIdentifier' | 'type' | 'settings' | 'isActive' | 'targetSettings'
>) => ({
  universalIdentifier,
  type,
  settings,
  isActive,
  targetSettings,
});

describe('workflows dispatched from their trigger rows (e2e)', () => {
  let objectMetadataId: string;
  let statusFieldMetadataId: string;
  let recordId: string;
  let objectNameSingular = OBJECT_NAME_SINGULAR;
  const coreWorkflowIds: string[] = [];
  let restoreTriggerRowsReconcileRecords: () => Promise<void>;

  const createActiveWorkflow = async (trigger: object) => {
    const { coreWorkflowId, coreWorkflowVersionId } = await createCoreWorkflow({
      name: 'Dispatched from its trigger row',
    });

    coreWorkflowIds.push(coreWorkflowId);

    await updateCoreWorkflowVersionTrigger({ coreWorkflowVersionId, trigger });

    const findCompaniesStep = await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: WorkflowActionType.FIND_RECORDS,
    });

    await updateCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      step: {
        ...findCompaniesStep,
        settings: {
          ...findCompaniesStep.settings,
          input: { objectName: 'company', limit: 1 },
        },
      },
    });
    await activateCoreWorkflowVersion({ coreWorkflowVersionId });

    return { coreWorkflowId, coreWorkflowVersionId };
  };

  const createWorkflowOnStatusContainingOpen = () =>
    createActiveWorkflow(
      buildTrigger({
        type: 'DATABASE_EVENT',
        settings: {
          eventName: `${objectNameSingular}.updated`,
          filter: {
            stepFilterGroups: [
              { id: STEP_FILTER_GROUP_ID, logicalOperator: 'AND' },
            ],
            stepFilters: [
              {
                id: uuidv4(),
                stepFilterGroupId: STEP_FILTER_GROUP_ID,
                type: 'TEXT',
                operand: 'CONTAINS',
                value: 'open',
                stepOutputKey: '{{trigger.properties.after.status}}',
              },
            ],
          },
        },
      }),
    );

  const updateRecord = async (data: object) => {
    const response = await makeGraphqlApiRequest(
      updateOneOperationFactory({
        objectMetadataSingularName: objectNameSingular,
        gqlFields: 'id',
        recordId,
        data,
      }),
    );

    expect(response.body.errors).toBeUndefined();
    await waitForAllJobsToFinish();
  };

  const countRuns = async (coreWorkflowId: string) =>
    (await findWorkflowRunsByCoreWorkflowId(coreWorkflowId)).length;

  const runReconcileCommand = () =>
    new ReconcileWorkflowTriggersSlowInstanceCommand(
      global.workflowTestServices.workspaceCache,
    ).runDataMigration(globalThis.testDataSource);

  beforeAll(async () => {
    jest.useRealTimers();
    restoreTriggerRowsReconcileRecords = await setTriggerRowsReconcilesRecorded(
      { reconciles: ['WORKFLOW'], isRecorded: true },
    );

    const {
      data: { createOneObject },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: OBJECT_NAME_SINGULAR,
        namePlural: `${OBJECT_NAME_SINGULAR}s`,
        labelSingular: 'Workflow dispatch gadget',
        labelPlural: 'Workflow dispatch gadgets',
        icon: 'IconBox',
        isLabelSyncedWithName: false,
      },
    });

    objectMetadataId = createOneObject.id;

    const {
      data: { createOneField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        objectMetadataId,
        name: 'status',
        label: 'Status',
        type: FieldMetadataType.TEXT,
        isLabelSyncedWithName: false,
      },
    });

    statusFieldMetadataId = createOneField.id;

    const response = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: OBJECT_NAME_SINGULAR,
        gqlFields: 'id',
        data: { name: 'Gadget', status: 'new' },
      }),
    );

    expect(response.body.errors).toBeUndefined();
    recordId = response.body.data.createWorkflowDispatchGadget.id;
    await waitForAllJobsToFinish();
  }, 180000);

  afterAll(async () => {
    await waitForAllJobsToFinish();
    await restoreTriggerRowsReconcileRecords();

    if (coreWorkflowIds.length > 0) {
      await deleteCoreWorkflows({ coreWorkflowIds });
    }

    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: objectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: objectMetadataId },
    });
  }, 120000);

  describe('record event with a filter', () => {
    let coreWorkflowId: string;
    let coreWorkflowVersionId: string;

    beforeAll(async () => {
      ({ coreWorkflowId, coreWorkflowVersionId } =
        await createWorkflowOnStatusContainingOpen());
    }, 60000);

    it('runs the workflow only for the records its condition matches', async () => {
      expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([
        expect.objectContaining({
          type: 'DATABASE_EVENT',
          settings: {
            objectMetadataId,
            action: 'updated',
            conditionTree: expect.objectContaining({
              type: 'FUNCTION_CALL',
            }),
          },
        }),
      ]);

      await updateRecord({ status: 'closed' });
      expect(await countRuns(coreWorkflowId)).toBe(0);

      await updateRecord({ status: 'open' });
      expect(await countRuns(coreWorkflowId)).toBe(1);
    });

    it('puts back the row the upgrade finds missing, and the workflow runs from it', async () => {
      const [engineRow] = await findTriggerRowsOfWorkflow(coreWorkflowId);

      await globalThis.testDataSource.query(
        `DELETE FROM core."trigger" WHERE id = $1`,
        [engineRow.id],
      );
      await runReconcileCommand();

      expect(
        (await findTriggerRowsOfWorkflow(coreWorkflowId)).map(toComparableRow),
      ).toEqual([toComparableRow(engineRow)]);

      await updateRecord({ status: 'open after the upgrade' });
      expect(await countRuns(coreWorkflowId)).toBe(2);
    });

    it('repairs a row left with the settings of another version, and clears the version an earlier build named in it', async () => {
      const [engineRow] = await findTriggerRowsOfWorkflow(coreWorkflowId);

      await globalThis.testDataSource.query(
        `UPDATE core."trigger" SET settings = $2, "targetSettings" = $3 WHERE id = $1`,
        [
          engineRow.id,
          JSON.stringify({ objectMetadataId, action: 'created' }),
          JSON.stringify({ workflowVersionUniversalIdentifier: uuidv4() }),
        ],
      );
      await global.workflowTestServices.workspaceCache.invalidateAndRecompute(
        SEED_APPLE_WORKSPACE_ID,
        ['flatTriggerMaps'],
      );

      await updateRecord({ status: 'open on a stale row' });
      expect(await countRuns(coreWorkflowId)).toBe(2);

      await runReconcileCommand();

      expect(
        (await findTriggerRowsOfWorkflow(coreWorkflowId)).map(toComparableRow),
      ).toEqual([toComparableRow(engineRow)]);

      await updateRecord({ status: 'open on the repaired row' });
      expect(await countRuns(coreWorkflowId)).toBe(3);
    });

    it('does not run a workflow whose row outlived its active version, and the upgrade removes that row', async () => {
      const orphan = await createWorkflowOnStatusContainingOpen();

      await globalThis.testDataSource.query(
        `UPDATE core."workflowVersion" SET status = 'DEACTIVATED' WHERE id = $1`,
        [orphan.coreWorkflowVersionId],
      );
      await global.workflowTestServices.workspaceCache.invalidateAndRecompute(
        SEED_APPLE_WORKSPACE_ID,
        ['flatWorkflowVersionMaps'],
      );

      expect(
        await findTriggerRowsOfWorkflow(orphan.coreWorkflowId),
      ).toHaveLength(1);

      await updateRecord({ status: 'open for an orphan row' });
      expect(await countRuns(orphan.coreWorkflowId)).toBe(0);

      await runReconcileCommand();

      expect(await findTriggerRowsOfWorkflow(orphan.coreWorkflowId)).toEqual(
        [],
      );

      const { flatTriggerMaps } =
        await global.workflowTestServices.workspaceCache.getOrRecompute(
          SEED_APPLE_WORKSPACE_ID,
          ['flatTriggerMaps'],
        );

      expect(
        Object.values(flatTriggerMaps.byUniversalIdentifier).filter(
          (flatTrigger) => flatTrigger?.workflowId === orphan.coreWorkflowId,
        ),
      ).toEqual([]);
    });

    it('removes at the upgrade the row of a workflow whose active version no longer derives one', async () => {
      const unconvertible = await createWorkflowOnStatusContainingOpen();

      await globalThis.testDataSource.query(
        `UPDATE core."workflowVersion"
         SET triggers = jsonb_set(
           triggers,
           '{0,settings,filter,stepFilters,0}',
           (triggers #> '{0,settings,filter,stepFilters,0}') || $2::jsonb
         )
         WHERE id = $1`,
        [
          unconvertible.coreWorkflowVersionId,
          JSON.stringify({
            type: 'DATE',
            operand: 'IS',
            value: '',
            stepOutputKey: 'tomorrow',
          }),
        ],
      );

      expect(
        await findTriggerRowsOfWorkflow(unconvertible.coreWorkflowId),
      ).toHaveLength(1);

      await runReconcileCommand();

      expect(
        await findTriggerRowsOfWorkflow(unconvertible.coreWorkflowId),
      ).toEqual([]);
    });

    it('keeps running it once the field of its condition and its object are renamed', async () => {
      await updateOneFieldMetadata({
        expectToFail: false,
        input: {
          idToUpdate: statusFieldMetadataId,
          updatePayload: { name: 'state' },
        },
      });
      await updateOneObjectMetadata({
        expectToFail: false,
        input: {
          idToUpdate: objectMetadataId,
          updatePayload: {
            nameSingular: RENAMED_OBJECT_NAME_SINGULAR,
            namePlural: `${RENAMED_OBJECT_NAME_SINGULAR}s`,
          },
        },
      });
      objectNameSingular = RENAMED_OBJECT_NAME_SINGULAR;

      await updateRecord({ state: 'done' });
      expect(await countRuns(coreWorkflowId)).toBe(4);

      await updateRecord({ state: 'reopened' });
      expect(await countRuns(coreWorkflowId)).toBe(5);
    });

    it('stops running it once its version is deactivated', async () => {
      await deactivateCoreWorkflowVersion({ coreWorkflowVersionId });

      expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([]);

      await updateRecord({ state: 'open again' });
      expect(await countRuns(coreWorkflowId)).toBe(5);
    });
  });

  describe('cron', () => {
    it('is enqueued by the job of its workspace when the tick fires', async () => {
      const { coreWorkflowId } = await createActiveWorkflow(
        buildTrigger({
          type: 'CRON',
          settings: { type: 'CUSTOM', pattern: '* * * * *' },
        }),
      );

      expect(await findTriggerRowsOfWorkflow(coreWorkflowId)).toEqual([
        expect.objectContaining({
          type: 'CRON',
          settings: { pattern: '* * * * *' },
        }),
      ]);
      expect(await countRuns(coreWorkflowId)).toBe(0);

      await getAppProviderByClassName<TriggerCronJob>(
        'TriggerCronJob',
      ).handle();

      await expectEventually(async () => {
        expect(await countRuns(coreWorkflowId)).toBe(1);
      });
    });
  });
});
