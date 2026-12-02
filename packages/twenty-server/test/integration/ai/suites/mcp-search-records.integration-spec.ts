import { randomUUID } from 'node:crypto';

import { gql } from 'graphql-tag';
import request from 'supertest';
import { generateApiKeyToken } from 'test/integration/graphql/utils/generate-api-key-token.util';
import { upsertObjectPermissions } from 'test/integration/metadata/suites/object-permission/utils/upsert-object-permissions.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { isDefined } from 'twenty-shared/utils';

type SearchRecordsHit = {
  objectName: string;
  id: string;
  label: string;
  imageUrl?: string;
};

type SearchRecordsOutput = {
  success: boolean;
  message: string;
  error?: string;
  result?: { records: SearchRecordsHit[]; hasNextPage: boolean };
  recordReferences?: {
    objectNameSingular: string;
    recordId: string;
    displayName: string;
  }[];
};

// One word no seeded record contains, so every hit is a record created here
const SEARCH_TERM = `Quillmoor${randomUUID().slice(0, 8)}`;

const callMcpTool = async ({
  token,
  toolName,
  toolArguments,
  path = '/mcp',
}: {
  token: string;
  toolName: string;
  toolArguments: Record<string, unknown>;
  path?: string;
}) => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .post(path)
    .set('Authorization', `Bearer ${token}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(
      JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/call',
        id: `call-${randomUUID()}`,
        params: { name: toolName, arguments: toolArguments },
      }),
    )
    .expect(200);

  const text = response.body.result?.content?.[0]?.text;

  jestExpectToBeDefined(text);

  return JSON.parse(text);
};

const searchRecords = ({
  token,
  toolArguments,
  path,
}: {
  token: string;
  toolArguments: Record<string, unknown>;
  path?: string;
}): Promise<SearchRecordsOutput> =>
  callMcpTool({ token, toolName: 'search_records', toolArguments, path });

describe('search_records MCP tool (integration)', () => {
  let companyId: string;
  let personId: string;
  let restrictedRoleId: string;
  let restrictedApiKeyId: string;
  let restrictedApiKeyToken: string;

  beforeAll(async () => {
    const companyOutput = await callMcpTool({
      token: API_KEY_ACCESS_TOKEN,
      toolName: 'create_records',
      toolArguments: {
        objectName: 'company',
        records: [{ name: `${SEARCH_TERM} Industries` }],
      },
    });

    companyId = companyOutput.result?.[0]?.id;
    jestExpectToBeDefined(companyId);

    const personOutput = await callMcpTool({
      token: API_KEY_ACCESS_TOKEN,
      toolName: 'create_records',
      toolArguments: {
        objectName: 'person',
        records: [{ name: { firstName: 'Ada', lastName: SEARCH_TERM } }],
      },
    });

    personId = personOutput.result?.[0]?.id;
    jestExpectToBeDefined(personId);

    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'MCP Search Records Role Without Companies',
        description: 'Reads every object but companies',
        icon: 'IconKey',
        canUpdateAllSettings: false,
        canAccessAllTools: true,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
        canBeAssignedToUsers: false,
        canBeAssignedToAgents: false,
        canBeAssignedToApiKeys: true,
      },
    });

    const createdRoleId = roleData?.createOneRole?.id;

    jestExpectToBeDefined(createdRoleId);
    restrictedRoleId = createdRoleId;

    await upsertObjectPermissions({
      expectToFail: false,
      input: {
        roleId: restrictedRoleId,
        objectPermissions: [
          {
            objectMetadataId: await findObjectMetadataIdByName('company'),
            canReadObjectRecords: false,
            canUpdateObjectRecords: false,
            canSoftDeleteObjectRecords: false,
            canDestroyObjectRecords: false,
          },
        ],
      },
    });

    const apiKeyResponse = await makeMetadataApiRequest({
      query: gql`
        mutation CreateApiKey($input: CreateApiKeyInput!) {
          createApiKey(input: $input) {
            id
          }
        }
      `,
      variables: {
        input: {
          name: 'MCP search records restricted key',
          expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          roleId: restrictedRoleId,
        },
      },
    });

    restrictedApiKeyId = apiKeyResponse.body.data?.createApiKey?.id;
    jestExpectToBeDefined(restrictedApiKeyId);

    const tokenResponse = await generateApiKeyToken({
      apiKeyId: restrictedApiKeyId,
      accessToken: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    restrictedApiKeyToken = tokenResponse.body.data?.generateApiKeyToken?.token;
    jestExpectToBeDefined(restrictedApiKeyToken);
  });

  afterAll(async () => {
    await deleteRecordsByIds('company', [companyId].filter(isDefined));
    await deleteRecordsByIds('person', [personId].filter(isDefined));

    if (isDefined(restrictedApiKeyId)) {
      await testDataSource.query('DELETE FROM core."apiKey" WHERE id = $1', [
        restrictedApiKeyId,
      ]);
    }

    if (isDefined(restrictedRoleId)) {
      await deleteOneRole({
        expectToFail: false,
        input: { idToDelete: restrictedRoleId },
      });
    }
  });

  it('should find records of every object by one text query', async () => {
    const output = await searchRecords({
      token: API_KEY_ACCESS_TOKEN,
      toolArguments: {
        query: SEARCH_TERM,
      },
    });

    expect(output.success).toBe(true);
    expect(output.result?.records).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          objectName: 'company',
          id: companyId,
          label: `${SEARCH_TERM} Industries`,
        }),
        expect.objectContaining({
          objectName: 'person',
          id: personId,
          label: `Ada ${SEARCH_TERM}`,
        }),
      ]),
    );
    expect(output.recordReferences).toEqual(
      expect.arrayContaining([
        {
          objectNameSingular: 'company',
          recordId: companyId,
          displayName: `${SEARCH_TERM} Industries`,
        },
        {
          objectNameSingular: 'person',
          recordId: personId,
          displayName: `Ada ${SEARCH_TERM}`,
        },
      ]),
    );
  });

  it('should only search the objects passed in objectNames', async () => {
    const output = await searchRecords({
      token: API_KEY_ACCESS_TOKEN,
      toolArguments: {
        query: SEARCH_TERM,
        objectNames: ['people'],
      },
    });

    expect(output.success).toBe(true);
    expect(output.result?.records.map(({ id }) => id)).toEqual([personId]);
  });

  it('should be preloaded in meta mode', async () => {
    const output = await searchRecords({
      token: API_KEY_ACCESS_TOKEN,
      toolArguments: { query: SEARCH_TERM, objectNames: ['company'] },
      path: '/mcp?mode=meta',
    });

    expect(output.result?.records.map(({ id }) => id)).toEqual([companyId]);
  });

  it('should return no record of an object the role cannot read', async () => {
    const output = await searchRecords({
      token: restrictedApiKeyToken,
      toolArguments: {
        query: SEARCH_TERM,
      },
    });

    expect(output.success).toBe(true);
    expect(output.result?.records.map(({ objectName }) => objectName)).toEqual([
      'person',
    ]);
  });

  it('should refuse to search an object the role cannot read', async () => {
    const output = await searchRecords({
      token: restrictedApiKeyToken,
      toolArguments: {
        query: SEARCH_TERM,
        objectNames: ['company'],
      },
    });

    expect(output.success).toBe(false);
    expect(output.error).toContain(
      'Not a searchable object you can read: company.',
    );
  });
});
