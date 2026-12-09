import { randomUUID } from 'node:crypto';

import request from 'supertest';
import {
  buildTestApplicationWorkflow,
  findTestWorkflowVersionId,
  logicFunctionStep,
  runCoreWorkflowVersion,
  type TestApplicationWorkflow,
  type TestWorkflowRun,
  waitForTestWorkflowRun,
} from 'test/integration/graphql/suites/workflow/utils/application-workflow-test.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { extractPathAndQueryFromUrl } from 'test/integration/metadata/suites/file/utils/file-by-id-url-helpers.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type Manifest } from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { FieldMetadataType, FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { type LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import {
  SEED_APPLE_WORKSPACE_ID,
  SEED_YCOMBINATOR_WORKSPACE_ID,
} from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
const RUN_ID = randomUUID();
const RUN_PREFIX = `Logic function files input ${RUN_ID}`;

const APP_ID = randomUUID();
const ROLE_ID = randomUUID();
const FUNCTION_ID = randomUUID();

type TestFile = {
  id: string;
  workspaceId: string;
  fileFolder: FileFolder;
  resourcePath: string;
  content: string;
};

const buildTestFile = ({
  filename,
  fileFolder,
  workspaceId = SEED_APPLE_WORKSPACE_ID,
}: {
  filename: string;
  fileFolder: FileFolder;
  workspaceId?: string;
}): TestFile => ({
  id: randomUUID(),
  workspaceId,
  fileFolder,
  resourcePath: `${RUN_ID}/${filename}`,
  content: `Content of ${filename}`,
});

const WORKFLOW_FILE = buildTestFile({
  filename: 'proposal.txt',
  fileFolder: FileFolder.Workflow,
});
const FILES_FIELD_FILE = buildTestFile({
  filename: 'contract.txt',
  fileFolder: FileFolder.FilesField,
});
const OTHER_WORKSPACE_FILE = buildTestFile({
  filename: 'other-workspace.txt',
  fileFolder: FileFolder.Workflow,
  workspaceId: SEED_YCOMBINATOR_WORKSPACE_ID,
});
const FORBIDDEN_FOLDER_FILE = buildTestFile({
  filename: 'forbidden-folder.txt',
  fileFolder: FileFolder.CorePicture,
});

const TEST_FILES = [
  WORKFLOW_FILE,
  FILES_FIELD_FILE,
  OTHER_WORKSPACE_FILE,
  FORBIDDEN_FOLDER_FILE,
];

const buildFilesInputWorkflow = ({
  name,
  input,
}: {
  name: string;
  input: Record<string, unknown>;
}): TestApplicationWorkflow =>
  buildTestApplicationWorkflow(`${RUN_PREFIX} ${name}`, [
    { ...logicFunctionStep(FUNCTION_ID), input },
  ]);

const ALLOWED_FILES_WORKFLOW = buildFilesInputWorkflow({
  name: 'allowed files',
  input: {
    messageText: 'Hello',
    attachments: [{ id: WORKFLOW_FILE.id, name: 'proposal.txt' }],
    message: {
      attachments: [
        { fileId: FILES_FIELD_FILE.id, label: 'contract', extension: '.txt' },
      ],
    },
  },
});
const OTHER_WORKSPACE_FILE_WORKFLOW = buildFilesInputWorkflow({
  name: 'other workspace file',
  input: {
    attachments: [{ id: OTHER_WORKSPACE_FILE.id, name: 'other-workspace.txt' }],
  },
});
const FORBIDDEN_FOLDER_FILE_WORKFLOW = buildFilesInputWorkflow({
  name: 'forbidden folder file',
  input: {
    message: {
      attachments: [
        { id: FORBIDDEN_FOLDER_FILE.id, name: 'forbidden-folder.txt' },
      ],
    },
  },
});

const TEST_WORKFLOWS = [
  ALLOWED_FILES_WORKFLOW,
  OTHER_WORKSPACE_FILE_WORKFLOW,
  FORBIDDEN_FOLDER_FILE_WORKFLOW,
];

const MANIFEST: Manifest = buildBaseManifest({
  appId: APP_ID,
  roleId: ROLE_ID,
  overrides: {
    roles: [
      {
        universalIdentifier: ROLE_ID,
        label: `Logic function files input role ${APP_ID}`,
        description: 'Role the application workflows run with',
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.WORKFLOWS],
      },
    ],
    logicFunctions: [
      {
        universalIdentifier: FUNCTION_ID,
        name: 'Logic function files input function',
        sourceHandlerPath: 'send-message.ts',
        builtHandlerPath: 'send-message.mjs',
        builtHandlerChecksum: '',
        handlerName: 'handler',
        workflowActionTriggerSettings: {
          label: 'Send message',
          inputSchema: [
            {
              type: 'object',
              properties: {
                messageText: { type: 'string' },
                attachments: { type: FieldMetadataType.FILES },
                message: {
                  type: 'object',
                  properties: {
                    attachments: { type: FieldMetadataType.FILES },
                  },
                },
              },
            },
          ],
        },
      },
    ],
    workflows: TEST_WORKFLOWS.map((workflow) => ({
      universalIdentifier: workflow.universalIdentifier,
      name: workflow.name,
      version: {
        trigger: {
          universalIdentifier: workflow.triggerUniversalIdentifier,
          type: 'MANUAL',
          nextStepIds: [workflow.steps[0].universalIdentifier],
        },
        steps: workflow.steps,
      },
    })),
  },
});

const findWorkspaceCustomApplicationUniversalIdentifier = async (
  workspaceId: string,
): Promise<string> => {
  const [workspaceCustomApplication]: { universalIdentifier: string }[] =
    await globalThis.testDataSource.query(
      `SELECT application."universalIdentifier"
       FROM core."workspace" workspace
       JOIN core."application" application
         ON application.id = workspace."workspaceCustomApplicationId"
       WHERE workspace.id = $1`,
      [workspaceId],
    );

  return workspaceCustomApplication.universalIdentifier;
};

const runWorkflowToEnd = async (
  workflow: TestApplicationWorkflow,
): Promise<TestWorkflowRun> => {
  const coreWorkflowVersionId = await findTestWorkflowVersionId({
    applicationUniversalIdentifier: APP_ID,
    workflow,
  });

  if (!isDefined(coreWorkflowVersionId)) {
    throw new Error(`Workflow version of "${workflow.name}" was not synced`);
  }

  const response = await runCoreWorkflowVersion(coreWorkflowVersionId);

  expect(response.body.errors).toBeUndefined();

  return waitForTestWorkflowRun(
    response.body.data.runCoreWorkflowVersion.workflowRunId,
    ({ status }) => ['COMPLETED', 'FAILED', 'STOPPED'].includes(status),
  );
};

const attachmentsWithDownloadUrlSchema = z.array(
  z.object({ downloadUrl: z.string() }),
);
const payloadWithDownloadUrlsSchema = z.object({
  attachments: attachmentsWithDownloadUrlSchema,
  message: z.object({ attachments: attachmentsWithDownloadUrlSchema }),
});

const downloadText = async (downloadUrl: string): Promise<string> => {
  const response = await request(global.app.getHttpServer()).get(
    extractPathAndQueryFromUrl(downloadUrl),
  );

  expect(response.status).toBe(200);

  return response.text;
};

describe('logic function step files inputs', () => {
  let fileStorageService: FileStorageService;
  let logicFunctionExecutorService: LogicFunctionExecutorService;
  let executeSpy: jest.SpiedFunction<LogicFunctionExecutorService['execute']>;
  const writtenFiles: (TestFile & {
    applicationUniversalIdentifier: string;
  })[] = [];

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APP_ID,
      name: 'Logic function files input',
      description: 'Application whose workflow action takes files',
      sourcePath: 'logic-function-files-input',
    });
    jest.useRealTimers();

    fileStorageService =
      getAppProviderByClassName<FileStorageService>('FileStorageService');
    logicFunctionExecutorService =
      getAppProviderByClassName<LogicFunctionExecutorService>(
        'LogicFunctionExecutorService',
      );

    for (const file of TEST_FILES) {
      const applicationUniversalIdentifier =
        await findWorkspaceCustomApplicationUniversalIdentifier(
          file.workspaceId,
        );

      await fileStorageService.writeFile({
        workspaceId: file.workspaceId,
        applicationUniversalIdentifier,
        fileFolder: file.fileFolder,
        resourcePath: file.resourcePath,
        fileId: file.id,
        sourceFile: file.content,
        settings: { isTemporaryFile: false, toDelete: false },
      });
      writtenFiles.push({ ...file, applicationUniversalIdentifier });
    }

    const installation = await syncApplication({ manifest: MANIFEST });

    expect(installation.errors).toBeUndefined();
  }, 120000);

  beforeEach(() => {
    executeSpy = jest
      .spyOn(logicFunctionExecutorService, 'execute')
      .mockResolvedValue({
        data: { sent: true },
        duration: 1,
        billedDurationMs: 1,
        logs: '',
        status: LogicFunctionExecutionStatus.SUCCESS,
      });
  });

  afterEach(() => {
    executeSpy.mockRestore();
  });

  afterAll(async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."workflowRun" WHERE "coreWorkflowId" IN (
         SELECT id FROM core.workflow
         WHERE "workspaceId" = $1 AND "universalIdentifier" = ANY($2)
       )`,
      [
        SEED_APPLE_WORKSPACE_ID,
        TEST_WORKFLOWS.map(({ universalIdentifier }) => universalIdentifier),
      ],
    );

    for (const file of writtenFiles) {
      await fileStorageService.deleteFile({
        workspaceId: file.workspaceId,
        applicationUniversalIdentifier: file.applicationUniversalIdentifier,
        fileFolder: file.fileFolder,
        resourcePath: file.resourcePath,
      });
    }

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APP_ID,
    });
  });

  it('hands the function a working download link for each file, nested inputs included', async () => {
    const workflowRun = await runWorkflowToEnd(ALLOWED_FILES_WORKFLOW);

    expect(workflowRun.status).toBe('COMPLETED');
    expect(executeSpy).toHaveBeenCalledTimes(1);

    const [{ payload }] = executeSpy.mock.calls[0];

    expect(payload).toEqual({
      messageText: 'Hello',
      attachments: [
        {
          filename: 'proposal.txt',
          contentType: 'text/plain',
          size: Buffer.byteLength(WORKFLOW_FILE.content),
          downloadUrl: expect.stringContaining(WORKFLOW_FILE.id),
        },
      ],
      message: {
        attachments: [
          {
            filename: 'contract.txt',
            contentType: 'text/plain',
            size: Buffer.byteLength(FILES_FIELD_FILE.content),
            downloadUrl: expect.stringContaining(FILES_FIELD_FILE.id),
          },
        ],
      },
    });

    const { attachments, message } =
      payloadWithDownloadUrlsSchema.parse(payload);

    expect(await downloadText(attachments[0].downloadUrl)).toBe(
      WORKFLOW_FILE.content,
    );
    expect(await downloadText(message.attachments[0].downloadUrl)).toBe(
      FILES_FIELD_FILE.content,
    );
  }, 120000);

  it.each([
    {
      title: 'a file of another workspace',
      workflow: OTHER_WORKSPACE_FILE_WORKFLOW,
      file: OTHER_WORKSPACE_FILE,
      filename: 'other-workspace.txt',
    },
    {
      title: 'a file outside the folders a step may attach',
      workflow: FORBIDDEN_FOLDER_FILE_WORKFLOW,
      file: FORBIDDEN_FOLDER_FILE,
      filename: 'forbidden-folder.txt',
    },
  ])(
    'fails the step without running the function for $title',
    async ({ workflow, file, filename }) => {
      const workflowRun = await runWorkflowToEnd(workflow);
      const [step] = workflow.steps;

      expect(workflowRun.status).toBe('FAILED');
      expect(
        workflowRun.state.stepInfos[step.universalIdentifier],
      ).toMatchObject({
        status: 'FAILED',
        error: `File(s) not found: ${filename} (${file.id})`,
      });
      expect(executeSpy).not.toHaveBeenCalled();
    },
    120000,
  );
});
