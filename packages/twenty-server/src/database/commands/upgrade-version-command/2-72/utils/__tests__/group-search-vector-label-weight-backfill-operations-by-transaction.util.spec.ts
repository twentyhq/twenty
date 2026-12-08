import { type SearchVectorLabelWeightBackfillOperation } from 'src/database/commands/upgrade-version-command/2-72/utils/build-search-vector-label-weight-backfill-operations.util';
import { groupSearchVectorLabelWeightBackfillOperationsByTransaction } from 'src/database/commands/upgrade-version-command/2-72/utils/group-search-vector-label-weight-backfill-operations-by-transaction.util';
import { type SearchVectorTableState } from 'src/database/commands/upgrade-version-command/2-72/utils/read-search-vector-table-state-by-table-name.util';
import { SEARCH_VECTOR_OWN_TRANSACTION_ESTIMATED_ROW_COUNT } from 'src/database/commands/upgrade-version-command/2-72/utils/search-vector-own-transaction-estimated-row-count.constant';

const buildOperation = (
  tableName: string,
): SearchVectorLabelWeightBackfillOperation => ({
  tableName,
  action: {
    type: 'update',
    metadataName: 'fieldMetadata',
    universalIdentifier: `${tableName}-search-vector`,
    update: {},
    rebuildSearchVector: true,
  },
});

const group = (
  operations: SearchVectorLabelWeightBackfillOperation[],
  searchVectorTableStates: [string, SearchVectorTableState][],
) =>
  groupSearchVectorLabelWeightBackfillOperationsByTransaction({
    operations,
    searchVectorTableStateByTableName: new Map(searchVectorTableStates),
  }).map((actions) =>
    actions.map(({ universalIdentifier }) => universalIdentifier),
  );

describe('groupSearchVectorLabelWeightBackfillOperationsByTransaction', () => {
  it('should rebuild small tables together and each big table in its own transaction', () => {
    expect(
      group(
        [
          buildOperation('person'),
          buildOperation('note'),
          buildOperation('company'),
          buildOperation('_pet'),
        ],
        [
          [
            'person',
            {
              isLabelWeighted: false,
              estimatedRowCount:
                SEARCH_VECTOR_OWN_TRANSACTION_ESTIMATED_ROW_COUNT,
            },
          ],
          ['note', { isLabelWeighted: false, estimatedRowCount: 1_000 }],
          ['company', { isLabelWeighted: false, estimatedRowCount: 2_000_000 }],
          ['_pet', { isLabelWeighted: false, estimatedRowCount: -1 }],
        ],
      ),
    ).toEqual([
      ['note-search-vector', '_pet-search-vector'],
      ['person-search-vector'],
      ['company-search-vector'],
    ]);
  });

  it('should skip columns already weighted and tables without a searchVector column', () => {
    expect(
      group(
        [
          buildOperation('person'),
          buildOperation('note'),
          buildOperation('task'),
        ],
        [
          ['person', { isLabelWeighted: true, estimatedRowCount: 2_000_000 }],
          ['note', { isLabelWeighted: false, estimatedRowCount: 10 }],
        ],
      ),
    ).toEqual([['note-search-vector']]);
  });

  it('should return no transaction when every column is already weighted', () => {
    expect(
      group(
        [buildOperation('person')],
        [['person', { isLabelWeighted: true, estimatedRowCount: 10 }]],
      ),
    ).toEqual([]);
  });
});
