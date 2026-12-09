import { randomUUID } from 'node:crypto';

import {
  buildTestApplicationManifest,
  buildTestApplicationWorkflow,
  countTestCompanies,
  createCompanyStep,
  findTestWorkflowVersionId,
  logicFunctionStep,
  runCoreWorkflowVersion,
  waitForTestWorkflowRun,
} from 'test/integration/graphql/suites/workflow/utils/application-workflow-test.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { isDefined } from 'twenty-shared/utils';

import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WorkflowRunStatus } from 'src/modules/workflow/common/standard-objects/workflow-run.workspace-entity';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const PREFIX = `Reported failure app workflow ${randomUUID()}`;
const APP_ID = randomUUID();
const FUNCTION_ID = randomUUID();

const COMPANY_NAME = `${PREFIX} company`;

const REPORTED_FAILURES = [
  {
    reported: 'its error',
    data: {
      success: false,
      status: 'ERROR',
      message: 'People Data Labs enrichment failed.',
      error: 'A valid IPv4 or IPv6 address is required.',
    },
    expectedError: 'A valid IPv4 or IPv6 address is required.',
  },
  {
    reported: 'its message when it has no error',
    data: { success: false, message: 'People Data Labs enrichment failed.' },
    expectedError: 'People Data Labs enrichment failed.',
  },
  {
    reported: 'a generic error when it has neither',
    data: { success: false, errored: 2 },
    expectedError:
      'Logic function "Application workflow test function" reported a failure',
  },
];

const WORKFLOW = buildTestApplicationWorkflow(PREFIX, [
  logicFunctionStep(FUNCTION_ID),
  createCompanyStep(COMPANY_NAME),
]);

const [LOGIC_FUNCTION_STEP, CREATE_COMPANY_STEP] = WORKFLOW.steps;

describe('application logic function step returning success false without throwing', () => {
  let coreWorkflowVersionId: string;
  const createdWorkflowRunIds: string[] = [];

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_ID,
      name: 'Application workflow reported failure',
      description: 'Application whose function reports a failure',
      sourcePath: 'application-workflow-reported-failure',
    });
    jest.useRealTimers();

    const installation = await syncApplication({
      manifest: buildTestApplicationManifest({
        applicationUniversalIdentifier: APP_ID,
        roleUniversalIdentifier: randomUUID(),
        companyPermissionUniversalIdentifier: randomUUID(),
        logicFunctionUniversalIdentifier: FUNCTION_ID,
        workflows: [WORKFLOW],
      }),
    });

    expect(installation.errors).toBeUndefined();

    const versionId = await findTestWorkflowVersionId({
      applicationUniversalIdentifier: APP_ID,
      workflow: WORKFLOW,
    });

    if (!isDefined(versionId)) {
      throw new Error(`${WORKFLOW.name} was not installed`);
    }

    coreWorkflowVersionId = versionId;
  }, 180000);

  afterAll(async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."workflowRun" WHERE id = ANY($1)`,
      [createdWorkflowRunIds],
    );
    await globalThis.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."company" WHERE name LIKE $1`,
      [`${PREFIX}%`],
    );
    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_ID,
    });
    jest.useFakeTimers();
  });

  it.each(REPORTED_FAILURES)(
    'fails the step with $reported',
    async ({ data, expectedError }) => {
      const executeSpy = jest
        .spyOn(
          getAppProviderByClassName<LogicFunctionExecutorService>(
            'LogicFunctionExecutorService',
          ),
          'execute',
        )
        .mockResolvedValue({
          data,
          duration: 1,
          billedDurationMs: 1,
          logs: '',
          status: LogicFunctionExecutionStatus.SUCCESS,
        });

      try {
        const response = await runCoreWorkflowVersion(coreWorkflowVersionId);

        expect(response.body.errors).toBeUndefined();

        const workflowRunId =
          response.body.data.runCoreWorkflowVersion.workflowRunId;

        createdWorkflowRunIds.push(workflowRunId);

        const workflowRun = await waitForTestWorkflowRun(
          workflowRunId,
          ({ status }) =>
            status === WorkflowRunStatus.FAILED ||
            status === WorkflowRunStatus.COMPLETED,
        );

        expect(workflowRun.status).toBe(WorkflowRunStatus.FAILED);
        expect(
          workflowRun.state.stepInfos[LOGIC_FUNCTION_STEP.universalIdentifier],
        ).toMatchObject({ status: 'FAILED', error: expectedError });
        expect(
          workflowRun.state.stepInfos[CREATE_COMPANY_STEP.universalIdentifier]
            .status,
        ).toBe('NOT_STARTED');
        expect(executeSpy).toHaveBeenCalledTimes(1);
        expect(executeSpy).toHaveBeenCalledWith(
          expect.objectContaining({ workspaceId: SEED_APPLE_WORKSPACE_ID }),
        );
        expect(await countTestCompanies(COMPANY_NAME)).toBe(0);
      } finally {
        executeSpy.mockRestore();
      }
    },
    120000,
  );
});
