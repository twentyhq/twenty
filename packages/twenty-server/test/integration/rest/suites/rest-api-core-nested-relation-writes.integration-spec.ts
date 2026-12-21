import { TEST_COMPANY_1_ID } from 'test/integration/constants/test-company-ids.constant';
import { TEST_PERSON_1_ID } from 'test/integration/constants/test-person-ids.constant';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { createRelationBetweenObjects } from 'test/integration/metadata/suites/object-metadata/utils/create-relation-between-objects.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { makeRestApiRequest } from 'test/integration/rest/utils/make-rest-api-request.util';
import { deleteRecordsByIds } from 'test/integration/utils/delete-records-by-ids';
import { FieldMetadataType } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { RelationType } from 'src/engine/metadata-modules/field-metadata/interfaces/relation-type.interface';

const COMPANY_DOMAIN = 'https://nested-writes-company.com';

describe('Core REST API nested relation writes', () => {
  let createdCompanyIds: string[] = [];
  let createdTaskIds: string[] = [];
  let createdTaskTargetIds: string[] = [];

  beforeAll(async () => {
    await deleteRecordsByIds('person', [TEST_PERSON_1_ID]);
    await deleteRecordsByIds('company', [TEST_COMPANY_1_ID]);
    await makeRestApiRequest({
      method: 'post',
      path: '/companies',
      body: {
        id: TEST_COMPANY_1_ID,
        name: 'Nested writes company',
        domainName: { primaryLinkUrl: COMPANY_DOMAIN },
      },
    }).expect(201);
  });

  afterEach(async () => {
    await deleteRecordsByIds('taskTarget', createdTaskTargetIds);
    await deleteRecordsByIds('task', createdTaskIds);
    await deleteRecordsByIds('person', [TEST_PERSON_1_ID]);
    await deleteRecordsByIds('company', createdCompanyIds);
    createdCompanyIds = [];
    createdTaskIds = [];
    createdTaskTargetIds = [];
  });

  afterAll(async () => {
    await deleteRecordsByIds('company', [TEST_COMPANY_1_ID]);
  });

  const getPersonCompanyId = async (personId: string) => {
    const response = await makeRestApiRequest({
      method: 'get',
      path: `/people/${personId}`,
    }).expect(200);

    return response.body.data.person.companyId;
  };

  it('should connect a many-to-one relation by a unique field', async () => {
    await makeRestApiRequest({
      method: 'post',
      path: '/people',
      body: {
        id: TEST_PERSON_1_ID,
        company: {
          connect: {
            where: { domainName: { primaryLinkUrl: COMPANY_DOMAIN } },
          },
        },
      },
    }).expect(201);

    expect(await getPersonCompanyId(TEST_PERSON_1_ID)).toBe(TEST_COMPANY_1_ID);
  });

  it('should fail to connect when no record matches the unique field', async () => {
    const response = await makeRestApiRequest({
      method: 'post',
      path: '/people',
      body: {
        id: TEST_PERSON_1_ID,
        company: {
          connect: {
            where: {
              domainName: { primaryLinkUrl: 'https://no-such-company.com' },
            },
          },
        },
      },
    }).expect(400);

    expect(response.body.messages[0]).toContain(
      'Expected 1 record to connect to company, but found 0',
    );
  });

  it('should create the related record in the same call', async () => {
    const companyId = v4();

    createdCompanyIds.push(companyId);

    await makeRestApiRequest({
      method: 'post',
      path: '/people',
      body: {
        id: TEST_PERSON_1_ID,
        company: { create: { id: companyId, name: 'Created with person' } },
      },
    }).expect(201);

    expect(await getPersonCompanyId(TEST_PERSON_1_ID)).toBe(companyId);

    const company = await makeRestApiRequest({
      method: 'get',
      path: `/companies/${companyId}`,
    }).expect(200);

    expect(company.body.data.company.name).toBe('Created with person');
  });

  it('should disconnect a many-to-one relation on update', async () => {
    await makeRestApiRequest({
      method: 'post',
      path: '/people',
      body: { id: TEST_PERSON_1_ID, companyId: TEST_COMPANY_1_ID },
    }).expect(201);

    await makeRestApiRequest({
      method: 'patch',
      path: `/people/${TEST_PERSON_1_ID}`,
      body: { company: { disconnect: true } },
    }).expect(200);

    expect(await getPersonCompanyId(TEST_PERSON_1_ID)).toBeNull();
  });

  it('should reject a nested create on update', async () => {
    await makeRestApiRequest({
      method: 'post',
      path: '/people',
      body: { id: TEST_PERSON_1_ID },
    }).expect(201);

    const response = await makeRestApiRequest({
      method: 'patch',
      path: `/people/${TEST_PERSON_1_ID}`,
      body: { company: { create: { name: 'Should not exist' } } },
    }).expect(400);

    expect(response.body.messages[0]).toContain(
      'Nested relation create is not supported in this operation',
    );
  });

  it('should link a new task to a record from the junction side in one call', async () => {
    await makeRestApiRequest({
      method: 'post',
      path: '/people',
      body: { id: TEST_PERSON_1_ID },
    }).expect(201);

    const taskId = v4();
    const taskTargetId = v4();

    createdTaskIds.push(taskId);
    createdTaskTargetIds.push(taskTargetId);

    await makeRestApiRequest({
      method: 'post',
      path: '/taskTargets',
      body: {
        id: taskTargetId,
        targetPersonId: TEST_PERSON_1_ID,
        task: { create: { id: taskId, title: 'Send the proposal' } },
      },
    }).expect(201);

    const taskTarget = await makeRestApiRequest({
      method: 'get',
      path: `/taskTargets/${taskTargetId}`,
    }).expect(200);

    expect(taskTarget.body.data.taskTarget).toMatchObject({
      taskId,
      targetPersonId: TEST_PERSON_1_ID,
    });

    const task = await makeRestApiRequest({
      method: 'get',
      path: `/tasks/${taskId}`,
    }).expect(200);

    expect(task.body.data.task.title).toBe('Send the proposal');
  });

  it('should reject a one-to-many write from the parent', async () => {
    const taskId = v4();

    createdTaskIds.push(taskId);

    const response = await makeRestApiRequest({
      method: 'post',
      path: '/tasks',
      body: {
        id: taskId,
        title: 'Linked from the parent',
        taskTargets: { create: [{ targetCompanyId: TEST_COMPANY_1_ID }] },
      },
    }).expect(400);

    expect(response.body.messages[0]).toContain(
      'One-to-many relation taskTargets field does not support write operations',
    );

    await makeRestApiRequest({
      method: 'get',
      path: `/tasks/${taskId}`,
    }).expect(404);
  });

  describe('nested create depth', () => {
    let nodeObjectMetadataId: string;

    beforeAll(async () => {
      const {
        data: {
          createOneObject: { id },
        },
      } = await createOneObjectMetadata({
        expectToFail: false,
        input: {
          nameSingular: 'nestedWriteNode',
          namePlural: 'nestedWriteNodes',
          labelSingular: 'Nested Write Node',
          labelPlural: 'Nested Write Nodes',
          icon: 'IconHierarchy',
        },
      });

      nodeObjectMetadataId = id;

      await createRelationBetweenObjects({
        objectMetadataId: nodeObjectMetadataId,
        targetObjectMetadataId: nodeObjectMetadataId,
        relationType: RelationType.MANY_TO_ONE,
        type: FieldMetadataType.RELATION,
        name: 'parent',
        label: 'Parent',
        targetFieldLabel: 'Children',
        targetFieldIcon: 'IconHierarchy',
      });
    });

    afterAll(async () => {
      await updateOneObjectMetadata({
        expectToFail: false,
        input: {
          idToUpdate: nodeObjectMetadataId,
          updatePayload: { isActive: false },
        },
      });
      await deleteOneObjectMetadata({
        expectToFail: false,
        input: { idToDelete: nodeObjectMetadataId },
      });
    });

    const buildNestedParents = (depth: number): Record<string, unknown> =>
      depth === 0
        ? { name: 'Root' }
        : {
            name: `Level ${depth}`,
            parent: { create: buildNestedParents(depth - 1) },
          };

    const countNodes = async () => {
      const response = await makeRestApiRequest({
        method: 'get',
        path: '/nestedWriteNodes?limit=50',
      }).expect(200);

      return response.body.data.nestedWriteNodes.length;
    };

    it('should create five levels of nested records', async () => {
      await makeRestApiRequest({
        method: 'post',
        path: '/nestedWriteNodes',
        body: buildNestedParents(5),
      }).expect(201);

      expect(await countNodes()).toBe(6);
    });

    it('should reject a sixth level and create nothing', async () => {
      const nodeCountBefore = await countNodes();

      const response = await makeRestApiRequest({
        method: 'post',
        path: '/nestedWriteNodes',
        body: buildNestedParents(6),
      }).expect(400);

      expect(response.body.messages[0]).toContain(
        'Nested relation create depth cannot exceed 5',
      );
      expect(await countNodes()).toBe(nodeCountBefore);
    });
  });
});
