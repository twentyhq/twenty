import { getRecordGqlFieldsFromRecordExportSelections } from '@/object-record/record-index/export/utils/getRecordGqlFieldsFromRecordExportSelections';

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
});
