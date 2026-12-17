import { createAttachmentWithFile } from 'test/integration/ai/utils/create-attachment-with-file.util';
import { readDevSeedSampleFile } from 'test/integration/ai/utils/read-dev-seed-sample-file.util';
import { readFileThroughMcp } from 'test/integration/ai/utils/read-file-through-mcp.util';
import { type FlociLambdaDriver } from 'test/integration/logic-function-lambda/types/floci-lambda-driver.type';
import { switchToFlociLambdaDriver } from 'test/integration/logic-function-lambda/utils/switch-to-floci-lambda-driver.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';

import { FILE_TEXT_EXTRACTOR_FUNCTION_NAME_PREFIX } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/file-text-extractor-function-name-prefix.constant';

const LAMBDA_TEST_TIMEOUT_MS = 300_000;

describe('File text extraction on the Lambda driver', () => {
  let flociLambdaDriver: FlociLambdaDriver;
  const createdAttachmentIds: string[] = [];

  const readAttachedFile = async ({
    filename,
    content,
  }: {
    filename: string;
    content: Buffer;
  }) => {
    const { attachmentId, fileId } = await createAttachmentWithFile({
      filename,
      content,
    });

    createdAttachmentIds.push(attachmentId);

    return readFileThroughMcp({
      objectName: 'attachment',
      recordId: attachmentId,
      fieldName: 'file',
      fileId,
    });
  };

  beforeAll(async () => {
    jest.useRealTimers();
    flociLambdaDriver = await switchToFlociLambdaDriver();
  }, LAMBDA_TEST_TIMEOUT_MS);

  afterAll(async () => {
    await deleteRecordsByIds('attachment', createdAttachmentIds);
    await flociLambdaDriver?.restore();
  }, LAMBDA_TEST_TIMEOUT_MS);

  it(
    'reads the text of a PDF in the extractor Lambda',
    async () => {
      const result = await readAttachedFile({
        filename: 'contract.pdf',
        content: await readDevSeedSampleFile('sample-contract.pdf'),
      });

      expect(result.isError).toBe(false);
      expect(result.content).toContainEqual({
        type: 'text',
        text: '[Page 1 of 1]\nSample Contract Document',
      });

      const { Functions: functions = [] } =
        await flociLambdaDriver.lambdaClient.listFunctions({});

      expect(
        functions.some((lambdaFunction) =>
          lambdaFunction.FunctionName?.startsWith(
            `${FILE_TEXT_EXTRACTOR_FUNCTION_NAME_PREFIX}-`,
          ),
        ),
      ).toBe(true);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  it(
    'reports why the extractor Lambda could not read a file',
    async () => {
      const result = await readAttachedFile({
        filename: 'blank.csv',
        content: Buffer.from('   '),
      });

      expect(result.isError).toBe(true);
      expect(JSON.stringify(result.content)).toContain('holds no text');
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );
});
