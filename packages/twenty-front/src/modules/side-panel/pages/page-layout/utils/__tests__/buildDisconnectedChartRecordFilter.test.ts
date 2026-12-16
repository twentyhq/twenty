import { buildDisconnectedChartRecordFilter } from '@/side-panel/pages/page-layout/utils/buildDisconnectedChartRecordFilter';
import { FieldMetadataType, RecordFilterOperand } from 'twenty-shared/types';

describe('buildDisconnectedChartRecordFilter', () => {
  it('builds an empty rule on the field, like Add rule', () => {
    expect(
      buildDisconnectedChartRecordFilter({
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
      buildDisconnectedChartRecordFilter({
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
