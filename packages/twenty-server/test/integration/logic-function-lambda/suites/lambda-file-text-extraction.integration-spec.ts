import { paginateListFunctions } from '@aws-sdk/client-lambda';
import { createAttachmentWithFile } from 'test/integration/ai/utils/create-attachment-with-file.util';
import { readDevSeedSampleFile } from 'test/integration/ai/utils/read-dev-seed-sample-file.util';
import { readFileThroughMcp } from 'test/integration/ai/utils/read-file-through-mcp.util';
import { type FlociLambdaDriver } from 'test/integration/logic-function-lambda/types/floci-lambda-driver.type';
import { clearCachedLambdaFunctions } from 'test/integration/logic-function-lambda/utils/clear-cached-lambda-functions.util';
import { switchToFlociLambdaDriver } from 'test/integration/logic-function-lambda/utils/switch-to-floci-lambda-driver.util';
import { deleteConfigVariable } from 'test/integration/twenty-config/utils/delete-config-variable.util';
import { updateConfigVariable } from 'test/integration/twenty-config/utils/update-config-variable.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';

import { FILE_TEXT_EXTRACTION_ISOLATED_FUNCTION } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-isolated-function.constant';

const LAMBDA_TEST_TIMEOUT_MS = 300_000;
const SUBNET_IDS = ['subnet-0a1', 'subnet-0b2'];

describe('File text extraction on the Lambda driver', () => {
  let flociLambdaDriver: FlociLambdaDriver;
  let networkConfigVariables: Record<string, string | string[]>;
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

  const getSubnetIdsOfExtractorFunctions = async () => {
    const subnetIds: string[][] = [];

    for await (const page of paginateListFunctions(
      { client: flociLambdaDriver.lambdaClient },
      {},
    )) {
      for (const lambdaFunction of page.Functions ?? []) {
        if (
          lambdaFunction.FunctionName?.startsWith(
            `${FILE_TEXT_EXTRACTION_ISOLATED_FUNCTION.name}-`,
          )
        ) {
          subnetIds.push(lambdaFunction.VpcConfig?.SubnetIds ?? []);
        }
      }
    }

    return subnetIds;
  };

  beforeAll(async () => {
    jest.useRealTimers();
    flociLambdaDriver = await switchToFlociLambdaDriver();

    const { privateKey } = await crypto.subtle.generateKey('Ed25519', true, [
      'sign',
      'verify',
    ]);

    networkConfigVariables = {
      LOGIC_FUNCTION_LAMBDA_SUBNET_IDS: SUBNET_IDS,
      LOGIC_FUNCTION_LAMBDA_SECURITY_GROUP_IDS: ['sg-0c3'],
      LOGIC_FUNCTION_EGRESS_PROXY_URL: 'http://127.0.0.1:3128',
      LOGIC_FUNCTION_EGRESS_PROXY_TOKEN_PRIVATE_KEY: Buffer.from(
        await crypto.subtle.exportKey('pkcs8', privateKey),
      ).toString('base64'),
    };
  }, LAMBDA_TEST_TIMEOUT_MS);

  afterAll(async () => {
    await deleteRecordsByIds('attachment', createdAttachmentIds);
    await flociLambdaDriver?.restore();
  }, LAMBDA_TEST_TIMEOUT_MS);

  it(
    'refuses to read a file while the Lambda would have open internet access',
    async () => {
      const result = await readAttachedFile({
        filename: 'contract.pdf',
        content: await readDevSeedSampleFile('sample-contract.pdf'),
      });

      expect(result.content).toContainEqual({
        type: 'text',
        text: 'The text of contract.pdf could not be read: Files cannot be read as text on this server, use code_interpreter instead',
      });
      expect(await getSubnetIdsOfExtractorFunctions()).toEqual([]);
    },
    LAMBDA_TEST_TIMEOUT_MS,
  );

  describe('with the Lambda VPC and egress proxy configured', () => {
    beforeAll(async () => {
      for (const [key, value] of Object.entries(networkConfigVariables)) {
        await updateConfigVariable({ input: { key, value } });
      }

      await clearCachedLambdaFunctions();
    }, LAMBDA_TEST_TIMEOUT_MS);

    afterAll(async () => {
      for (const key of Object.keys(networkConfigVariables)) {
        await deleteConfigVariable({ input: { key } });
      }
    }, LAMBDA_TEST_TIMEOUT_MS);

    it(
      'reads the text of a PDF in an extractor Lambda inside the VPC',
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
        expect(await getSubnetIdsOfExtractorFunctions()).toEqual([SUBNET_IDS]);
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
});
