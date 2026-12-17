import { buildDisconnectedRecordFilter } from '@/side-panel/pages/page-layout/utils/buildDisconnectedRecordFilter';
import { RecordFilterOperand } from 'twenty-shared/types';

const buildRecordFilter = ({
  bindingField,
  fieldTypeAndLabel,
}: Pick<
  Parameters<typeof buildDisconnectedRecordFilter>[0],
  'bindingField' | 'fieldTypeAndLabel'
>) =>
  buildDisconnectedRecordFilter({
    bindingField,
    fieldTypeAndLabel,
    recordFilterGroupId: 'root',
    positionInRecordFilterGroup: 3,
  });

describe('buildDisconnectedRecordFilter', () => {
  it('builds an empty rule on the field, like Add rule', () => {
    expect(
      buildRecordFilter({
        bindingField: {
          fieldMetadataId: 'close-date',
          relationTargetFieldMetadataId: null,
          subFieldName: null,
        },
        fieldTypeAndLabel: { type: 'DATE', label: 'Close date' },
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
      buildRecordFilter({
        bindingField: {
          fieldMetadataId: 'amount',
          relationTargetFieldMetadataId: null,
          subFieldName: 'amountMicros',
        },
        fieldTypeAndLabel: { type: 'CURRENCY', label: 'Amount' },
      }).subFieldName,
    ).toBe('amountMicros');
  });

  it('keeps the field reached through a relation', () => {
    expect(
      buildRecordFilter({
        bindingField: {
          fieldMetadataId: 'company',
          relationTargetFieldMetadataId: 'company-account-owner',
          subFieldName: null,
        },
        fieldTypeAndLabel: {
          type: 'RELATION',
          label: 'Company → Account Owner',
        },
      }),
    ).toMatchObject({
      fieldMetadataId: 'company',
      relationTargetFieldMetadataId: 'company-account-owner',
      type: 'RELATION',
      subFieldName: null,
      label: 'Company → Account Owner',
    });
  });

  it('keeps the workspace member of an actor field', () => {
    expect(
      buildRecordFilter({
        bindingField: {
          fieldMetadataId: 'created-by',
          relationTargetFieldMetadataId: null,
          subFieldName: 'workspaceMemberId',
        },
        fieldTypeAndLabel: { type: 'ACTOR', label: 'Created by' },
      }),
    ).toMatchObject({
      type: 'ACTOR',
      subFieldName: 'workspaceMemberId',
      operand: RecordFilterOperand.IS,
    });
  });

  it('keeps the workspace member of an actor field reached through a relation', () => {
    expect(
      buildRecordFilter({
        bindingField: {
          fieldMetadataId: 'company',
          relationTargetFieldMetadataId: 'company-created-by',
          subFieldName: 'workspaceMemberId',
        },
        fieldTypeAndLabel: { type: 'ACTOR', label: 'Company → Created by' },
      }),
    ).toMatchObject({
      relationTargetFieldMetadataId: 'company-created-by',
      type: 'ACTOR',
      subFieldName: 'workspaceMemberId',
      operand: RecordFilterOperand.IS,
    });
  });
});
