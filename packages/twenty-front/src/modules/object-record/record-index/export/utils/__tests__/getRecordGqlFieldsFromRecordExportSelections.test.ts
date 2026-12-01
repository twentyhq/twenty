import { getRecordGqlFieldsFromRecordExportSelections } from '@/object-record/record-index/export/utils/getRecordGqlFieldsFromRecordExportSelections';
import { type RecordGqlFieldsRelationWithArguments } from 'twenty-shared/types';
import { computeRelationWithArgumentsResponseKey } from 'twenty-shared/utils';

describe('getRecordGqlFieldsFromRecordExportSelections', () => {
  it('selects scalar leaves, composite sub-fields and fields of a related record', () => {
    expect(
      getRecordGqlFieldsFromRecordExportSelections([
        { fieldName: 'id', selections: [] },
        {
          fieldName: 'name',
          selections: [{ fieldName: 'lastName', selections: [] }],
        },
        {
          fieldName: 'company',
          selections: [
            {
              fieldName: 'address',
              selections: [{ fieldName: 'addressCity', selections: [] }],
            },
          ],
        },
      ]),
    ).toEqual({
      id: true,
      name: { lastName: true },
      company: { address: { addressCity: true } },
    });
  });

  it('selects a related-records selection with arguments as the relation the table queries, under its response key', () => {
    const relationWithArguments: RecordGqlFieldsRelationWithArguments = {
      relationFieldName: 'pointOfContactForOpportunities',
      filter: { stage: { in: ['NEW'] } },
      first: 3,
      aggregateGqlFieldNames: ['totalCount'],
      recordGqlFields: { id: true, name: true },
    };
    const responseKey = computeRelationWithArgumentsResponseKey(
      relationWithArguments,
    );

    expect(
      getRecordGqlFieldsFromRecordExportSelections([
        {
          fieldName: 'pointOfContactForOpportunities',
          responseKey,
          arguments: { filter: { stage: { in: ['NEW'] } }, first: 3 },
          relationObjectNameSingular: 'opportunity',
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
      ]),
    ).toEqual({ [responseKey]: relationWithArguments });
  });
});
