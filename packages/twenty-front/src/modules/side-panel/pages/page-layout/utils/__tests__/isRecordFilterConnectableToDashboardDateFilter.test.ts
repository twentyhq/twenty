import { isRecordFilterConnectableToDashboardDateFilter } from '@/side-panel/pages/page-layout/utils/isRecordFilterConnectableToDashboardDateFilter';
import { FieldMetadataType } from 'twenty-shared/types';

const fieldMetadataItems = [
  { id: 'close-date', type: FieldMetadataType.DATE, isActive: true },
  { id: 'created-at', type: FieldMetadataType.DATE_TIME, isActive: true },
  { id: 'archived-at', type: FieldMetadataType.DATE_TIME, isActive: false },
  { id: 'stage', type: FieldMetadataType.SELECT, isActive: true },
  { id: 'company', type: FieldMetadataType.RELATION, isActive: true },
];

describe('isRecordFilterConnectableToDashboardDateFilter', () => {
  it('should accept a filter on an active date or date and time field', () => {
    expect(
      isRecordFilterConnectableToDashboardDateFilter({
        recordFilter: { fieldMetadataId: 'close-date' },
        fieldMetadataItems,
      }),
    ).toBe(true);
    expect(
      isRecordFilterConnectableToDashboardDateFilter({
        recordFilter: { fieldMetadataId: 'created-at' },
        fieldMetadataItems,
      }),
    ).toBe(true);
  });

  it('should reject a filter on a field that is not a date, is deactivated or is unknown', () => {
    expect(
      isRecordFilterConnectableToDashboardDateFilter({
        recordFilter: { fieldMetadataId: 'stage' },
        fieldMetadataItems,
      }),
    ).toBe(false);
    expect(
      isRecordFilterConnectableToDashboardDateFilter({
        recordFilter: { fieldMetadataId: 'archived-at' },
        fieldMetadataItems,
      }),
    ).toBe(false);
    expect(
      isRecordFilterConnectableToDashboardDateFilter({
        recordFilter: { fieldMetadataId: 'deleted-field' },
        fieldMetadataItems,
      }),
    ).toBe(false);
  });

  it('should reject a filter on a date reached through a relation or a sub field', () => {
    expect(
      isRecordFilterConnectableToDashboardDateFilter({
        recordFilter: {
          fieldMetadataId: 'close-date',
          relationTargetFieldMetadataId: 'company-created-at',
        },
        fieldMetadataItems,
      }),
    ).toBe(false);
    expect(
      isRecordFilterConnectableToDashboardDateFilter({
        recordFilter: {
          fieldMetadataId: 'close-date',
          subFieldName: 'amountMicros',
        },
        fieldMetadataItems,
      }),
    ).toBe(false);
  });
});
