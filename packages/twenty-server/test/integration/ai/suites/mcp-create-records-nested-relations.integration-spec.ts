import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { v4 } from 'uuid';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

type CreatedRecord = { id: string };

const COMPANY_ID = v4();
const COMPANY_DOMAIN = `https://mcp-nested-${COMPANY_ID.slice(0, 8)}.com`;

// create_records is listed to MCP clients, so it is called by name like an agent does
const createRecordsThroughMcp = async ({
  objectName,
  records,
}: {
  objectName: string;
  records: Record<string, unknown>[];
}): Promise<ToolOutput<CreatedRecord[]>> => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .post('/mcp')
    .set('Authorization', `Bearer ${API_KEY_ACCESS_TOKEN}`)
    .set('Content-Type', 'application/json')
    .set('Accept', 'application/json')
    .send(
      JSON.stringify({
        jsonrpc: '2.0',
        method: 'tools/call',
        id: `call-${randomUUID()}`,
        params: { name: 'create_records', arguments: { objectName, records } },
      }),
    )
    .expect(200);

  const text = response.body.result?.content?.[0]?.text;

  jestExpectToBeDefined(text);

  return JSON.parse(text) as ToolOutput<CreatedRecord[]>;
};

describe('create_records MCP tool nested relation writes (integration)', () => {
  let createdPersonIds: string[] = [];
  let createdTaskIds: string[] = [];
  let createdTaskTargetIds: string[] = [];

  beforeAll(async () => {
    const output = await createRecordsThroughMcp({
      objectName: 'company',
      records: [
        {
          id: COMPANY_ID,
          name: 'MCP nested company',
          domainName: { primaryLinkUrl: COMPANY_DOMAIN },
        },
      ],
    });

    expect(output).toMatchObject({ success: true });
  });

  afterEach(async () => {
    await deleteRecordsByIds('taskTarget', createdTaskTargetIds);
    await deleteRecordsByIds('task', createdTaskIds);
    await deleteRecordsByIds('person', createdPersonIds);
    createdPersonIds = [];
    createdTaskIds = [];
    createdTaskTargetIds = [];
  });

  afterAll(async () => {
    await deleteRecordsByIds('company', [COMPANY_ID]);
  });

  it('should record the API key the call came through on the created record', async () => {
    const company = await makeRestApiRequest({
      method: 'get',
      path: `/companies/${COMPANY_ID}`,
    }).expect(200);

    expect(company.body.data.company.createdBy).toMatchObject({
      source: 'AGENT',
      context: { apiKeyId: expect.any(String) },
    });
  });

  it('should connect a many-to-one relation by a unique field', async () => {
    const personId = v4();

    createdPersonIds.push(personId);

    const output = await createRecordsThroughMcp({
      objectName: 'person',
      records: [
        {
          id: personId,
          company: {
            connect: {
              where: { domainName: { primaryLinkUrl: COMPANY_DOMAIN } },
            },
          },
        },
      ],
    });

    expect(output).toMatchObject({ success: true });

    const person = await makeRestApiRequest({
      method: 'get',
      path: `/people/${personId}`,
    }).expect(200);

    expect(person.body.data.person.companyId).toBe(COMPANY_ID);
  });

  it('should create a task linked to a person in one call from the junction side', async () => {
    const personId = v4();
    const taskId = v4();
    const taskTargetId = v4();

    createdPersonIds.push(personId);
    createdTaskIds.push(taskId);
    createdTaskTargetIds.push(taskTargetId);

    await createRecordsThroughMcp({
      objectName: 'person',
      records: [{ id: personId }],
    });

    const output = await createRecordsThroughMcp({
      objectName: 'taskTarget',
      records: [
        {
          id: taskTargetId,
          targetPersonId: personId,
          task: { create: { id: taskId, title: 'Send the proposal' } },
        },
      ],
    });

    expect(output).toMatchObject({ success: true });

    const taskTarget = await makeRestApiRequest({
      method: 'get',
      path: `/taskTargets/${taskTargetId}`,
    }).expect(200);

    expect(taskTarget.body.data.taskTarget).toMatchObject({
      taskId,
      targetPersonId: personId,
    });
  });

  it('should report an error for a one-to-many write from the parent', async () => {
    const taskId = v4();

    createdTaskIds.push(taskId);

    const output = await createRecordsThroughMcp({
      objectName: 'task',
      records: [
        {
          id: taskId,
          title: 'Linked from the parent',
          taskTargets: { create: [{ targetCompanyId: COMPANY_ID }] },
        },
      ],
    });

    expect(output.success).toBe(false);
    expect(JSON.stringify(output)).toContain(
      'One-to-many relation taskTargets field does not support write operations',
    );
  });
});
