import { isRecordFilterConnectableToDashboardFilter } from '@/side-panel/pages/page-layout/utils/isRecordFilterConnectableToDashboardFilter';
import { type FieldMetadataItemRelation } from '@/object-metadata/types/FieldMetadataItemRelation';
import { FieldMetadataType } from 'twenty-shared/types';
import { RelationType } from '~/generated-metadata/graphql';

const buildRelation = (type: RelationType): FieldMetadataItemRelation => ({
  type,
  sourceFieldMetadata: { id: 'company-field', name: 'company' },
  targetFieldMetadata: { id: 'people-field', name: 'people' },
  sourceObjectMetadata: {
    id: 'person-object-id',
    nameSingular: 'person',
    namePlural: 'people',
  },
  targetObjectMetadata: {
    id: 'company-object-id',
    nameSingular: 'company',
    namePlural: 'companies',
  },
});

const fieldMetadataItems = [
  { id: 'close-date', type: FieldMetadataType.DATE, isActive: true },
  { id: 'created-at', type: FieldMetadataType.DATE_TIME, isActive: true },
  { id: 'archived-at', type: FieldMetadataType.DATE_TIME, isActive: false },
  { id: 'stage', type: FieldMetadataType.SELECT, isActive: true },
  { id: 'tags', type: FieldMetadataType.MULTI_SELECT, isActive: true },
  { id: 'name', type: FieldMetadataType.TEXT, isActive: true },
  { id: 'emails', type: FieldMetadataType.EMAILS, isActive: true },
  { id: 'data', type: FieldMetadataType.RAW_JSON, isActive: true },
  { id: 'amount', type: FieldMetadataType.CURRENCY, isActive: true },
  {
    id: 'company',
    type: FieldMetadataType.RELATION,
    relation: buildRelation(RelationType.MANY_TO_ONE),
    isActive: true,
  },
  {
    id: 'people',
    type: FieldMetadataType.RELATION,
    relation: buildRelation(RelationType.ONE_TO_MANY),
    isActive: true,
  },
];

describe('isRecordFilterConnectableToDashboardFilter', () => {
  it('should accept a filter on an active date, select, multi-select or many-to-one relation field', () => {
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
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'company' },
        fieldMetadataItems,
      }),
    ).toBe(true);
  });

  it('should reject a filter on a field of another type, a one-to-many relation, deactivated or unknown', () => {
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'data' },
        fieldMetadataItems,
      }),
    ).toBe(false);
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'people' },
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

  it('should accept a currency amount rule but not its currency code', () => {
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: {
          fieldMetadataId: 'amount',
          subFieldName: 'amountMicros',
        },
        fieldMetadataItems,
      }),
    ).toBe(true);
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: {
          fieldMetadataId: 'amount',
          subFieldName: 'currencyCode',
        },
        fieldMetadataItems,
      }),
    ).toBe(false);
  });

  it('should accept a whole text field rule but not one part of it', () => {
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: { fieldMetadataId: 'name' },
        fieldMetadataItems,
      }),
    ).toBe(true);
    expect(
      isRecordFilterConnectableToDashboardFilter({
        recordFilter: {
          fieldMetadataId: 'emails',
          subFieldName: 'primaryEmail',
        },
        fieldMetadataItems,
      }),
    ).toBe(false);
  });
});
