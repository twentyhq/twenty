import { randomUUID } from 'node:crypto';

import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { findOneOperationFactory } from 'test/integration/graphql/utils/find-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import { FieldActorSource } from 'twenty-shared/types';

import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const COMPANY = {
  objectMetadataSingularName: 'company',
  gqlFields: 'id updatedBy { source workspaceMemberId }',
};
const recordId = randomUUID();

const updateByHand = async (name: string) => {
  const { body } = await makeGraphqlApiRequest(
    updateOneOperationFactory({ ...COMPANY, recordId, data: { name } }),
  );

  return body.data.updateCompany.updatedBy;
};

const readUpdatedBy = async () => {
  const { body } = await makeGraphqlApiRequest(
    findOneOperationFactory({ ...COMPANY, filter: { id: { eq: recordId } } }),
  );

  return body.data.company.updatedBy;
};

describe('who a record tool says changed a record (integration)', () => {
  beforeAll(async () => {
    await makeGraphqlApiRequest(
      createOneOperationFactory({
        ...COMPANY,
        data: { id: recordId, name: 'Attribution' },
      }),
    );
  });

  afterAll(async () => {
    await makeGraphqlApiRequest(
      destroyOneOperationFactory({ ...COMPANY, recordId }),
    );
  });

  it.each([
    [
      'update_record',
      { objectName: 'company', id: recordId, data: { name: 'By a tool' } },
    ],
    [
      'update_records',
      {
        objectName: 'company',
        filter: { id: { eq: recordId } },
        data: { name: 'By a tool' },
      },
    ],
  ])(
    'attributes %s to the assistant of the member, and their own edit to them',
    async (toolName, toolArguments) => {
      const workspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JANE;

      expect(await updateByHand('By hand')).toMatchObject({
        source: FieldActorSource.MANUAL,
        workspaceMemberId,
      });

      const { isError } = await callMcpTool({
        toolName,
        toolArguments,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });

      expect(isError).toBe(false);
      expect(await readUpdatedBy()).toMatchObject({
        source: FieldActorSource.AGENT,
        workspaceMemberId,
      });
    },
  );
});
