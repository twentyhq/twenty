import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';
import { v4 } from 'uuid';

type CreatedRecord = { id: string };

const COMPANY_ID = v4();
const COMPANY_DOMAIN = `https://mcp-nested-${COMPANY_ID.slice(0, 8)}.com`;

describe('create_records MCP tool nested relation writes (integration)', () => {
  let createdPersonIds: string[] = [];
  let createdTaskIds: string[] = [];
  let createdTaskTargetIds: string[] = [];

  beforeAll(async () => {
    const output = await executeToolThroughMcp<CreatedRecord[]>({
      toolName: 'create_records',
      toolArguments: {
        objectName: 'company',
        records: [
          {
            id: COMPANY_ID,
            name: 'MCP nested company',
            domainName: { primaryLinkUrl: COMPANY_DOMAIN },
          },
        ],
      },
    });

    expect(output.success).toBe(true);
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

  it('should connect a many-to-one relation by a unique field', async () => {
    const personId = v4();

    createdPersonIds.push(personId);

    const output = await executeToolThroughMcp<CreatedRecord[]>({
      toolName: 'create_records',
      toolArguments: {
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
      },
    });

    expect(output.success).toBe(true);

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

    await executeToolThroughMcp({
      toolName: 'create_records',
      toolArguments: { objectName: 'person', records: [{ id: personId }] },
    });

    const output = await executeToolThroughMcp<CreatedRecord[]>({
      toolName: 'create_records',
      toolArguments: {
        objectName: 'taskTarget',
        records: [
          {
            id: taskTargetId,
            targetPersonId: personId,
            task: { create: { id: taskId, title: 'Send the proposal' } },
          },
        ],
      },
    });

    expect(output.success).toBe(true);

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

    const output = await executeToolThroughMcp({
      toolName: 'create_records',
      toolArguments: {
        objectName: 'task',
        records: [
          {
            id: taskId,
            title: 'Linked from the parent',
            taskTargets: { create: [{ targetCompanyId: COMPANY_ID }] },
          },
        ],
      },
    });

    expect(output.success).toBe(false);
    expect(JSON.stringify(output)).toContain(
      'One-to-many relation taskTargets field does not support write operations',
    );
  });
});
