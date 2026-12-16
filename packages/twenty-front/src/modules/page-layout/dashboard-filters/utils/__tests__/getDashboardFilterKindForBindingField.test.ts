import { getDashboardFilterKindForBindingField } from '@/page-layout/dashboard-filters/utils/getDashboardFilterKindForBindingField';
import { type FieldMetadataItemRelation } from '@/object-metadata/types/FieldMetadataItemRelation';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  PageLayoutFilterType,
  RelationType,
} from '~/generated-metadata/graphql';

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
  { id: 'created-by', type: FieldMetadataType.ACTOR, isActive: true },
  {
    id: 'company-account-owner',
    type: FieldMetadataType.RELATION,
    relation: buildRelation(RelationType.MANY_TO_ONE),
    isActive: true,
  },
  { id: 'company-tagline', type: FieldMetadataType.TEXT, isActive: true },
  {
    id: 'company-created-at',
    type: FieldMetadataType.DATE_TIME,
    isActive: true,
  },
  { id: 'company-old-field', type: FieldMetadataType.TEXT, isActive: false },
  {
    id: 'people',
    type: FieldMetadataType.RELATION,
    relation: buildRelation(RelationType.ONE_TO_MANY),
    isActive: true,
  },
];

const fieldMetadataItemByIdMap = new Map(
  fieldMetadataItems.map((field) => [field.id, field]),
);

const isConnectable = (
  bindingField: Partial<
    Parameters<typeof getDashboardFilterKindForBindingField>[0]['bindingField']
  > & { fieldMetadataId: string },
) =>
  isDefined(
    getDashboardFilterKindForBindingField({
      bindingField: {
        relationTargetFieldMetadataId: null,
        subFieldName: null,
        ...bindingField,
      },
      fieldMetadataItemByIdMap,
      workspaceMemberObjectMetadataId: 'workspace-member-object-id',
    }),
  );

describe('getDashboardFilterKindForBindingField', () => {
  it('should accept a filter on an active date, select, multi-select or many-to-one relation field', () => {
    expect(isConnectable({ fieldMetadataId: 'close-date' })).toBe(true);
    expect(isConnectable({ fieldMetadataId: 'created-at' })).toBe(true);
    expect(isConnectable({ fieldMetadataId: 'stage' })).toBe(true);
    expect(isConnectable({ fieldMetadataId: 'tags' })).toBe(true);
    expect(isConnectable({ fieldMetadataId: 'company' })).toBe(true);
  });

  it('should reject a filter on a field of another type, a one-to-many relation, deactivated or unknown', () => {
    expect(isConnectable({ fieldMetadataId: 'data' })).toBe(false);
    expect(isConnectable({ fieldMetadataId: 'people' })).toBe(false);
    expect(isConnectable({ fieldMetadataId: 'archived-at' })).toBe(false);
    expect(isConnectable({ fieldMetadataId: 'deleted-field' })).toBe(false);
  });

  it('should reject a hop from a non-relation field or a date sub field', () => {
    expect(
      isConnectable({
        fieldMetadataId: 'close-date',
        relationTargetFieldMetadataId: 'company-created-at',
      }),
    ).toBe(false);
    expect(
      isConnectable({
        fieldMetadataId: 'close-date',
        subFieldName: 'amountMicros',
      }),
    ).toBe(false);
  });

  it('should accept a currency amount rule but not its currency code', () => {
    expect(
      isConnectable({
        fieldMetadataId: 'amount',
        subFieldName: 'amountMicros',
      }),
    ).toBe(true);
    expect(
      isConnectable({
        fieldMetadataId: 'amount',
        subFieldName: 'currencyCode',
      }),
    ).toBe(false);
  });

  it('should accept a whole text field rule but not one part of it', () => {
    expect(isConnectable({ fieldMetadataId: 'name' })).toBe(true);
    expect(
      isConnectable({
        fieldMetadataId: 'emails',
        subFieldName: 'primaryEmail',
      }),
    ).toBe(false);
  });

  it('should give the kind of the field reached through a many-to-one relation', () => {
    expect(
      getDashboardFilterKindForBindingField({
        bindingField: {
          fieldMetadataId: 'company',
          relationTargetFieldMetadataId: 'company-account-owner',
          subFieldName: null,
        },
        fieldMetadataItemByIdMap,
        workspaceMemberObjectMetadataId: 'workspace-member-object-id',
      }),
    ).toEqual({
      type: PageLayoutFilterType.RELATION,
      targetObjectMetadataId: 'company-object-id',
    });
    expect(
      isConnectable({
        fieldMetadataId: 'company',
        relationTargetFieldMetadataId: 'company-tagline',
      }),
    ).toBe(true);
    expect(
      isConnectable({
        fieldMetadataId: 'company',
        relationTargetFieldMetadataId: 'company-created-at',
      }),
    ).toBe(true);
    expect(
      isConnectable({
        fieldMetadataId: 'company',
        relationTargetFieldMetadataId: 'company-old-field',
      }),
    ).toBe(false);
    expect(
      isConnectable({
        fieldMetadataId: 'people',
        relationTargetFieldMetadataId: 'company-tagline',
      }),
    ).toBe(false);
  });

  it('should match the workspace member of an actor field to a workspace member filter, but not its other parts', () => {
    expect(
      getDashboardFilterKindForBindingField({
        bindingField: {
          fieldMetadataId: 'created-by',
          relationTargetFieldMetadataId: null,
          subFieldName: 'workspaceMemberId',
        },
        fieldMetadataItemByIdMap,
        workspaceMemberObjectMetadataId: 'workspace-member-object-id',
      }),
    ).toEqual({
      type: PageLayoutFilterType.RELATION,
      targetObjectMetadataId: 'workspace-member-object-id',
    });
    expect(
      isConnectable({ fieldMetadataId: 'created-by', subFieldName: 'source' }),
    ).toBe(false);
    expect(isConnectable({ fieldMetadataId: 'created-by' })).toBe(false);
  });
});
