/* @license Enterprise */

import {
  explainQueryPlanNodesWithSeqScansDisabled,
  type QueryPlanNode,
} from 'test/integration/utils/explain-query-plan-nodes-with-seq-scans-disabled.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { revokeRoleWideAccessToChannelObjects } from 'test/integration/utils/role-wide-access-to-channel-objects.util';
import { isDefined } from 'twenty-shared/utils';

import { type RecordAccessGroupPropagationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-propagation.service';
import { type RecordPermissionTransactionScope } from 'src/engine/permissions/types/record-permission-transaction-scope.type';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const WORKSPACE_SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const isTableReadNotNarrowedByIndex = (planNode: QueryPlanNode): boolean =>
  planNode['Node Type'] === 'Seq Scan' ||
  (!isDefined(planNode['Index Cond']) &&
    !isDefined(planNode['Recheck Cond']) &&
    (planNode.Filter ?? '').includes('SubPlan'));

describe('record access group propagation - related record lookup cost (integration)', () => {
  beforeAll(async () => {
    await revokeRoleWideAccessToChannelObjects();
  });

  it('follows the related record paths of a written message through an index', async () => {
    const tableReads: QueryPlanNode[] = [];
    const explainingTransactionScope: RecordPermissionTransactionScope = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      executeRawQuery: async (sql, parameters) => {
        const planNodes = await explainQueryPlanNodesWithSeqScansDisabled({
          dataSource: global.testDataSource,
          query: sql,
          parameters,
        });

        tableReads.push(
          ...planNodes.filter((planNode) =>
            isDefined(planNode['Relation Name']),
          ),
        );

        return global.testDataSource.query(sql, parameters);
      },
    };

    const [messageBefore]: ({ id: string } & Record<string, unknown>)[] =
      await global.testDataSource.query(
        `SELECT * FROM "${WORKSPACE_SCHEMA}"."message" WHERE "messageThreadId" IS NOT NULL LIMIT 1`,
      );

    await getAppProviderByClassName<RecordAccessGroupPropagationService>(
      'RecordAccessGroupPropagationService',
    ).findRelatedRecordsAfterRecordUpdated({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      objectMetadataId: await findObjectMetadataIdByName('message'),
      writtenRecordIds: [messageBefore.id],
      changedRecordIds: [messageBefore.id],
      recordsBefore: [messageBefore],
      transactionScope: explainingTransactionScope,
    });

    expect(tableReads.map((tableRead) => tableRead['Relation Name'])).toEqual(
      expect.arrayContaining([
        'messageParticipant',
        'messageChannelMessageAssociation',
        'messageChannelMessageAssociationMessageFolder',
        'messageThreadTarget',
      ]),
    );
    expect(
      tableReads
        .filter(isTableReadNotNarrowedByIndex)
        .map((tableRead) => tableRead['Relation Name']),
    ).toEqual([]);
  });
});
