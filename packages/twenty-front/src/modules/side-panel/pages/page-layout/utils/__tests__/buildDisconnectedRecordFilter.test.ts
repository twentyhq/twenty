import { buildDisconnectedRecordFilter } from '@/side-panel/pages/page-layout/utils/buildDisconnectedRecordFilter';
import { FieldMetadataType, RecordFilterOperand } from 'twenty-shared/types';

describe('buildDisconnectedRecordFilter', () => {
  it('builds an empty rule on the field, like Add rule', () => {
    expect(
      buildDisconnectedRecordFilter({
        fieldMetadataItem: {
          id: 'close-date',
          label: 'Close date',
          type: FieldMetadataType.DATE,
        },
        recordFilterGroupId: 'root',
        positionInRecordFilterGroup: 3,
      }),
    ).toMatchObject({
      fieldMetadataId: 'close-date',
      type: 'DATE',
      operand: RecordFilterOperand.IS_RELATIVE,
      value: '',
      recordFilterGroupId: 'root',
      positionInRecordFilterGroup: 3,
      label: 'Close date',
    });
  });

  it('targets the amount of a currency field', () => {
    expect(
      buildDisconnectedRecordFilter({
        fieldMetadataItem: {
          id: 'amount',
          label: 'Amount',
          type: FieldMetadataType.CURRENCY,
        },
        recordFilterGroupId: 'root',
        positionInRecordFilterGroup: 1,
      }).subFieldName,
    ).toBe('amountMicros');
  });
});
