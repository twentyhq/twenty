import { randomUUID } from 'crypto';

import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { restoreWorkspaceAccessGroups } from 'test/integration/permissions/utils/restore-workspace-access-groups.util';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const findPersonWithChats = (personId: string) =>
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
      filter: { id: { eq: personId } },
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
  const personId = randomUUID();
  const threadId = randomUUID();

  beforeAll(async () => {
    await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."person" ("id") VALUES ($1)`,
      [personId],
    );
    await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."inboxThread" ("id", "workspaceMemberId") VALUES ($1, $2)`,
      [threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
    );
    await global.testDataSource.query(
      `INSERT INTO "${SCHEMA}"."inboxThreadTarget" ("threadId", "targetPersonId") VALUES ($1, $2)`,
      [threadId, personId],
    );
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."accessGroup"
       WHERE "type" <> 'ALL_RECORDS'
         AND "objectMetadataId" IN (
           SELECT "id" FROM core."objectMetadata"
           WHERE "workspaceId" = $1 AND "nameSingular" LIKE 'inboxThread%'
         )`,
      [SEED_APPLE_WORKSPACE_ID],
    );
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."inboxThreadTarget" WHERE "threadId" = $1`,
      [threadId],
    );
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."inboxThread" WHERE "id" = $1`,
      [threadId],
    );
    await global.testDataSource.query(
      `DELETE FROM "${SCHEMA}"."person" WHERE "id" = $1`,
      [personId],
    );
    await restoreWorkspaceAccessGroups({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      recomputedObjectNamesSingular: ['inboxThread', 'inboxThreadTarget'],
    });
  });

  it('should return the parent record with an empty relation', async () => {
    const response = await findPersonWithChats(personId);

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
