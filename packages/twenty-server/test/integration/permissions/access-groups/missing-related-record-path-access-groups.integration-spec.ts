import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { restoreWorkspaceAccessGroups } from 'test/integration/permissions/utils/restore-workspace-access-groups.util';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const ACCESS_GROUP_TABLE = `"${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."accessGroup"`;

const findPeopleWithChats = () =>
  makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'person',
      objectMetadataPluralName: 'people',
      gqlFields: `
        id
        inboxThreadTargets {
          totalCount
          edges {
            node {
              id
            }
          }
        }
      `,
      first: 1,
    }),
    APPLE_JONY_MEMBER_ACCESS_TOKEN,
  );

const findChatTargets = () =>
  makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'inboxThreadTarget',
      objectMetadataPluralName: 'inboxThreadTargets',
      gqlFields: 'id',
    }),
    APPLE_JONY_MEMBER_ACCESS_TOKEN,
  );

describe('object readable through a related record whose access groups are missing', () => {
  beforeAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM ${ACCESS_GROUP_TABLE}
       WHERE "type" <> 'ALL_RECORDS'
         AND "objectMetadataId" IN (
           SELECT "id" FROM core."objectMetadata"
           WHERE "workspaceId" = $1 AND "nameSingular" LIKE 'inboxThread%'
         )`,
      [SEED_APPLE_WORKSPACE_ID],
    );
  });

  afterAll(async () => {
    await restoreWorkspaceAccessGroups({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      recomputedObjectNamesSingular: ['inboxThread', 'inboxThreadTarget'],
    });
  });

  it('should return the parent record with an empty relation', async () => {
    const response = await findPeopleWithChats();

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.people.edges).toHaveLength(1);
    expect(response.body.data.people.edges[0].node.inboxThreadTargets).toEqual({
      totalCount: 0,
      edges: [],
    });
  });

  it('should return no record to a direct query on the object', async () => {
    const response = await findChatTargets();

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.inboxThreadTargets.edges).toEqual([]);
  });
});
