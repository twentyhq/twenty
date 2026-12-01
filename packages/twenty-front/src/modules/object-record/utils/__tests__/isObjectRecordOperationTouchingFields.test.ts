import { isObjectRecordOperationTouchingFields } from '@/object-record/utils/isObjectRecordOperationTouchingFields';

const FIELD_NAMES = ['archivedAt'];

describe('isObjectRecordOperationTouchingFields', () => {
  it.each([
    ['a watched field', [{ archivedAt: '2026-11-30T10:00:00.000Z' }], true],
    ['only other fields', [{ lastReadAt: '2026-11-30T10:00:00.000Z' }], false],
  ])('tells an update of %s apart', (_, updatedFields, expected) => {
    expect(
      isObjectRecordOperationTouchingFields({
        operation: {
          type: 'update-one',
          result: { updateInput: { recordId: 'record-id', updatedFields } },
        },
        fieldNames: FIELD_NAMES,
      }),
    ).toBe(expected);
  });

  it.each([
    ['one of them touches a watched field', [{ archivedAt: null }], true],
    ['none of them touches a watched field', [{ lastReadAt: null }], false],
  ])(
    'tells an update of many records apart when %s',
    (_, secondRecordUpdatedFields, expected) => {
      expect(
        isObjectRecordOperationTouchingFields({
          operation: {
            type: 'update-many',
            result: {
              updateInputs: [
                { recordId: 'first', updatedFields: [{ lastReadAt: null }] },
                {
                  recordId: 'second',
                  updatedFields: secondRecordUpdatedFields,
                },
              ],
            },
          },
          fieldNames: FIELD_NAMES,
        }),
      ).toBe(expected);
    },
  );

  it('counts every operation that adds or removes records', () => {
    expect(
      isObjectRecordOperationTouchingFields({
        operation: { type: 'delete-one', deletedRecordId: 'record-id' },
        fieldNames: FIELD_NAMES,
      }),
    ).toBe(true);
  });
});
