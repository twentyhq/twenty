import { narrowDatabaseCrudCallToOneRecord } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/narrow-database-crud-call-to-one-record.util';

const RECORD_ID = '20202020-0000-4000-8000-000000000001';
const OTHER_RECORD_ID = '20202020-0000-4000-8000-000000000002';

describe('narrowDatabaseCrudCallToOneRecord', () => {
  it('should turn a one-record create into create_one', () => {
    expect(
      narrowDatabaseCrudCallToOneRecord({
        operation: 'create_many',
        args: { records: [{ name: 'Acme' }] },
      }),
    ).toEqual({ operation: 'create_one', args: { name: 'Acme' } });
  });

  it.each([{ eq: RECORD_ID }, { in: [RECORD_ID] }])(
    'should turn a delete of one id (%o) into delete_one',
    (idFilter) => {
      expect(
        narrowDatabaseCrudCallToOneRecord({
          operation: 'delete_many',
          args: { filter: { id: idFilter } },
        }),
      ).toEqual({ operation: 'delete_one', args: { id: RECORD_ID } });
    },
  );

  it.each([
    {
      operation: 'create_many' as const,
      args: { records: [{ name: 'Acme' }, { name: 'Globex' }] },
    },
    {
      operation: 'delete_many' as const,
      args: { filter: { id: { in: [RECORD_ID, OTHER_RECORD_ID] } } },
    },
    {
      operation: 'delete_many' as const,
      args: { filter: { id: { eq: RECORD_ID }, name: { eq: 'Acme' } } },
    },
    {
      operation: 'delete_many' as const,
      args: { filter: { name: { eq: 'Acme' } } },
    },
    {
      operation: 'update_many' as const,
      args: { filter: { id: { eq: RECORD_ID } }, data: { name: 'Acme' } },
    },
  ])(
    'should keep a call that may touch several records ($operation)',
    (call) => {
      expect(narrowDatabaseCrudCallToOneRecord(call)).toEqual(call);
    },
  );
});
