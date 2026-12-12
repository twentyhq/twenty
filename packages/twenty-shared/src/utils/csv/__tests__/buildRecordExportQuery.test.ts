import { type RecordGqlOperationOrderBy } from '@/types/RecordGqlOperationOrderBy';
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
    ).toEqual({
      query:
        'query ExportRecords($filter: PersonFilterInput, $orderBy: [PersonOrderByInput]) { people(filter: $filter, orderBy: $orderBy) { edges { node { id name { firstName lastName } company { name } } } } }',
      variables: {},
    });
  });

  it('selects the id when nothing else is selected, so the query stays valid', () => {
    expect(
      buildRecordExportQuery({
        objectNameSingular: 'person',
        objectNamePlural: 'people',
        selections: [],
      }).query,
    ).toContain('edges { node { id } }');
  });

  it('names the root and types the way the server registers names that are not camelCase', () => {
    expect(
      buildRecordExportQuery({
        objectNameSingular: 'demandeGRU',
        objectNamePlural: 'demandesGRU',
        selections: [],
      }).query,
    ).toBe(
      'query ExportRecords($filter: DemandeGruFilterInput, $orderBy: [DemandeGruOrderByInput]) { demandesGru(filter: $filter, orderBy: $orderBy) { edges { node { id } } } }',
    );
  });

  it('passes the arguments of a related-record selection as variables', () => {
    const filter = { stage: { in: ['NEW'] } };

    expect(
      buildRecordExportQuery({
        objectNameSingular: 'company',
        objectNamePlural: 'companies',
        selections: [
          {
            fieldName: 'opportunities',
            responseKey: 'opportunities_abc',
            arguments: {
              relationObjectNameSingular: 'opportunity',
              filter,
              first: 5,
            },
            selections: [
              { fieldName: 'totalCount', selections: [] },
              {
                fieldName: 'edges',
                selections: [
                  {
                    fieldName: 'node',
                    selections: [{ fieldName: 'name', selections: [] }],
                  },
                ],
              },
            ],
          },
        ],
      }),
    ).toEqual({
      query:
        'query ExportRecords($filter: CompanyFilterInput, $orderBy: [CompanyOrderByInput], $opportunities_abcFilter: OpportunityFilterInput, $opportunities_abcFirst: Int) { companies(filter: $filter, orderBy: $orderBy) { edges { node { opportunities_abc: opportunities(filter: $opportunities_abcFilter, first: $opportunities_abcFirst) { totalCount edges { node { name } } } } } } }',
      variables: { opportunities_abcFilter: filter, opportunities_abcFirst: 5 },
    });
  });

  it('passes the order of a related-record selection, and the arguments of nested selections', () => {
    const orderBy: RecordGqlOperationOrderBy = [{ name: 'AscNullsFirst' }];
    const { query, variables } = buildRecordExportQuery({
      objectNameSingular: 'company',
      objectNamePlural: 'companies',
      selections: [
        {
          fieldName: 'people',
          arguments: { relationObjectNameSingular: 'person', orderBy },
          selections: [
            {
              fieldName: 'edges',
              selections: [
                {
                  fieldName: 'node',
                  selections: [
                    {
                      fieldName: 'taskTargets',
                      arguments: {
                        relationObjectNameSingular: 'taskTarget',
                        first: 2,
                      },
                      selections: [{ fieldName: 'totalCount', selections: [] }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });

    expect(query).toContain(
      '$peopleOrderBy: [PersonOrderByInput], $taskTargetsFirst: Int',
    );
    expect(query).toContain(
      'people(orderBy: $peopleOrderBy) { edges { node { taskTargets(first: $taskTargetsFirst) { totalCount } } } }',
    );
    expect(variables).toEqual({ peopleOrderBy: orderBy, taskTargetsFirst: 2 });
  });

  it('rejects two selections with arguments that would declare the same variables', () => {
    const peopleWithFirst = (first: number) => ({
      fieldName: 'people',
      arguments: { relationObjectNameSingular: 'person', first },
      selections: [{ fieldName: 'totalCount', selections: [] }],
    });

    expect(() =>
      buildRecordExportQuery({
        objectNameSingular: 'company',
        objectNamePlural: 'companies',
        selections: [peopleWithFirst(1), peopleWithFirst(2)],
      }),
    ).toThrow('give them distinct response keys');
  });
});
