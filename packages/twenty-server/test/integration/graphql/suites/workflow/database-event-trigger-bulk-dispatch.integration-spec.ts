import { randomUUID } from 'node:crypto';

import {
  activateCoreWorkflowVersion,
  createCoreWorkflow,
  createCoreWorkflowVersionStep,
  deleteCoreWorkflows,
  updateCoreWorkflowVersionTrigger,
} from 'test/integration/graphql/suites/workflow/utils/core-workflow.util';
import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { isDefined } from 'twenty-shared/utils';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const schema = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const WORKFLOW_TRIGGER_JOB_NAME = 'WorkflowTriggerJob';

describe('Database event trigger bulk dispatch (e2e)', () => {
  let coreWorkflowId: string;
  const companyIds = [randomUUID(), randomUUID()];

  beforeAll(async () => {
    const createdCoreWorkflow = await createCoreWorkflow({
      name: 'Database event trigger bulk dispatch test',
    });

    coreWorkflowId = createdCoreWorkflow.coreWorkflowId;

    const { coreWorkflowVersionId } = createdCoreWorkflow;

    await updateCoreWorkflowVersionTrigger({
      coreWorkflowVersionId,
      trigger: {
        name: 'Company is created',
        type: 'DATABASE_EVENT',
        settings: { eventName: 'company.created', outputSchema: {} },
        nextStepIds: [],
        position: { x: 0, y: 0 },
      },
    });

    await createCoreWorkflowVersionStep({
      coreWorkflowVersionId,
      stepType: 'CODE',
    });

    await activateCoreWorkflowVersion({ coreWorkflowVersionId });
  });

  afterAll(async () => {
    jest.restoreAllMocks();
    await deleteRecordsByIds('company', companyIds);

    if (isDefined(coreWorkflowId)) {
      await global.testDataSource.query(
        `DELETE FROM "${schema}"."workflowRun" WHERE "coreWorkflowId" = $1`,
        [coreWorkflowId],
      );
      await deleteCoreWorkflows({ coreWorkflowIds: [coreWorkflowId] });
    }
  });

  it('enqueues the triggers of every record created together in one bulk add', async () => {
    const queueBulkAdd = jest.spyOn(
      global.app.get<MessageQueueService>(
        getQueueToken(MessageQueue.workflowQueue),
      ),
      'bulkAdd',
    );
    const findWorkflowTriggerBulkAdds = () =>
      queueBulkAdd.mock.calls
        .filter(([jobName]) => jobName === WORKFLOW_TRIGGER_JOB_NAME)
        .map(([, jobs]) =>
          jobs.filter(
            ({ data }) =>
              'workflowId' in data && data.workflowId === coreWorkflowId,
          ),
        )
        .filter((jobs) => jobs.length > 0);

    const response = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        data: companyIds.map((id) => ({ id, name: `Bulk dispatch ${id}` })),
      }),
    );

    expect(response.body.errors).toBeUndefined();

    await expectEventually(() => {
      expect(findWorkflowTriggerBulkAdds()).toHaveLength(1);
    });

    const [jobs] = findWorkflowTriggerBulkAdds();

    expect(jobs).toHaveLength(companyIds.length);
    expect(jobs).toEqual(
      expect.arrayContaining(
        companyIds.map((recordId) =>
          expect.objectContaining({
            data: expect.objectContaining({
              payload: expect.objectContaining({ recordId }),
            }),
          }),
        ),
      ),
    );
  });
});
