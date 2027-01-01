/* @license Enterprise */

import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import {
  explainQueryPlanNodesWithSeqScansDisabled,
  type QueryPlanNode,
} from 'test/integration/utils/explain-query-plan-nodes-with-seq-scans-disabled.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import {
  grantRoleWideAccessToChannelObjects,
  revokeRoleWideAccessToChannelObjects,
} from 'test/integration/utils/role-wide-access-to-channel-objects.util';
import { isDefined } from 'twenty-shared/utils';

import { type RecordPermissionQueryService } from 'src/engine/permissions/internal/record-permission-repository/services/record-permission-query.service';
import { compileNamedParameters } from 'src/engine/workspace-query-executor/utils/compile-named-parameters.util';

// With sequential scans disabled, a lookup no index can answer walks a whole
// index instead: an index scan without an index condition.
const isFullTableRead = (planNode: QueryPlanNode) =>
  planNode['Node Type'] === 'Seq Scan' ||
  (['Index Scan', 'Index Only Scan'].includes(planNode['Node Type']) &&
    !isDefined(planNode['Index Cond']));

describe('related record lookups of a destroyed message (integration)', () => {
  beforeAll(async () => {
    await grantRoleWideAccessToChannelObjects();
  });

  afterAll(async () => {
    await revokeRoleWideAccessToChannelObjects();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads the related record tables through an index', async () => {
    const createResponse = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'message',
        gqlFields: 'id',
        data: {
          subject: 'Related record lookup cost',
          receivedAt: new Date().toISOString(),
        },
      }),
      API_KEY_ACCESS_TOKEN,
    );

    expect(createResponse.body.errors).toBeUndefined();

    const executeSpy = jest.spyOn(
      getAppProviderByClassName<RecordPermissionQueryService>(
        'RecordPermissionQueryService',
      ),
      'execute',
    );

    const destroyResponse = await makeGraphqlApiRequest(
      destroyOneOperationFactory({
        objectMetadataSingularName: 'message',
        gqlFields: 'id',
        recordId: createResponse.body.data.createMessage.id,
      }),
      API_KEY_ACCESS_TOKEN,
    );

    expect(destroyResponse.body.errors).toBeUndefined();

    const planNodes: QueryPlanNode[] = [];

    for (const [{ query }] of executeSpy.mock.calls) {
      const { text, values } = compileNamedParameters(
        query.sql,
        query.parameters,
      );

      planNodes.push(
        ...(await explainQueryPlanNodesWithSeqScansDisabled({
          dataSource: global.testDataSource,
          query: text,
          parameters: values,
        })),
      );
    }

    const tableReads = planNodes.filter((planNode) =>
      isDefined(planNode['Relation Name']),
    );

    expect(tableReads.map((tableRead) => tableRead['Relation Name'])).toContain(
      'messageParticipant',
    );
    expect(
      tableReads
        .filter(isFullTableRead)
        .map((tableRead) => tableRead['Relation Name']),
    ).toEqual([]);
  });
});
