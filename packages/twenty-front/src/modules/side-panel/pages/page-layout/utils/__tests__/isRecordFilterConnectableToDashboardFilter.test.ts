import { isRecordFilterConnectableToDashboardFilter } from '@/side-panel/pages/page-layout/utils/isRecordFilterConnectableToDashboardFilter';
import { FieldMetadataType } from 'twenty-shared/types';

const fieldMetadataItems = [
  { id: 'close-date', type: FieldMetadataType.DATE, isActive: true },
  { id: 'created-at', type: FieldMetadataType.DATE_TIME, isActive: true },
  { id: 'archived-at', type: FieldMetadataType.DATE_TIME, isActive: false },
  { id: 'stage', type: FieldMetadataType.SELECT, isActive: true },
  { id: 'tags', type: FieldMetadataType.MULTI_SELECT, isActive: true },
  { id: 'name', type: FieldMetadataType.TEXT, isActive: true },
  { id: 'company', type: FieldMetadataType.RELATION, isActive: true },
];

describe('isRecordFilterConnectableToDashboardFilter', () => {
  it('should accept a filter on an active date, select or multi-select field', () => {
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'close-date' },
        fieldMetadataItems,
      }),
    ).toBe(true);
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'created-at' },
        fieldMetadataItems,
      }),
    ).toBe(true);
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'stage' },
        fieldMetadataItems,
      }),
    ).toBe(true);
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'tags' },
        fieldMetadataItems,
      }),
    ).toBe(true);
  });

  it('should reject a filter on a field of another type, deactivated or unknown', () => {
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'name' },
        fieldMetadataItems,
      }),
    ).toBe(false);
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'archived-at' },
        fieldMetadataItems,
      }),
    ).toBe(false);
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'deleted-field' },
        fieldMetadataItems,
      }),
    ).toBe(false);
  });

  it('should reject a filter on a date reached through a relation or a sub field', () => {
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: {
          fieldMetadataId: 'close-date',
          relationTargetFieldMetadataId: 'company-created-at',
        },
        fieldMetadataItems,
      }),
    ).toBe(false);
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: {
          fieldMetadataId: 'close-date',
          subFieldName: 'amountMicros',
        },
        fieldMetadataItems,
      }),
    ).toBe(false);
  });
});
