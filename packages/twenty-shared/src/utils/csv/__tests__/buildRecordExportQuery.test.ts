import { buildRecordExportQuery } from '@/utils/csv/buildRecordExportQuery';

describe('buildRecordExportQuery', () => {
  it('writes a findMany query selecting the export fields in order', () => {
    expect(
      buildRecordExportQuery({
        objectNameSingular: 'person',
        objectNamePlural: 'people',
        selections: [
          { fieldName: 'id', selections: [] },
          {
            fieldName: 'name',
            selections: [
              { fieldName: 'firstName', selections: [] },
              { fieldName: 'lastName', selections: [] },
            ],
          },
          {
            fieldName: 'company',
            selections: [{ fieldName: 'name', selections: [] }],
          },
        ],
      }),
    ).toBe(
      'query ExportRecords($filter: PersonFilterInput, $orderBy: [PersonOrderByInput]) { people(filter: $filter, orderBy: $orderBy) { edges { node { id name { firstName lastName } company { name } } } } }',
    );
  });
});
