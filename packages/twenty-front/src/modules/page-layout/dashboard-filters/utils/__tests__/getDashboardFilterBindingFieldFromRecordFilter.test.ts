import { getDashboardFilterBindingFieldFromRecordFilter } from '@/page-layout/dashboard-filters/utils/getDashboardFilterBindingFieldFromRecordFilter';

describe('getDashboardFilterBindingFieldFromRecordFilter', () => {
  it('should bind a currency amount rule to the whole currency field', () => {
    expect(
      getDashboardFilterBindingFieldFromRecordFilter({
        fieldMetadataId: 'amount',
        subFieldName: 'amountMicros',
      }),
    ).toEqual({
      fieldMetadataId: 'amount',
      relationTargetFieldMetadataId: null,
      subFieldName: null,
    });
  });

  it('should keep the relation hop and any other part of the field', () => {
    expect(
      getDashboardFilterBindingFieldFromRecordFilter({
        fieldMetadataId: 'created-by',
        relationTargetFieldMetadataId: 'company-account-owner',
        subFieldName: 'workspaceMemberId',
      }),
    ).toEqual({
      fieldMetadataId: 'created-by',
      relationTargetFieldMetadataId: 'company-account-owner',
      subFieldName: 'workspaceMemberId',
    });
  });
});
