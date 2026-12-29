import { getDashboardFilterBindingFilteredFieldOnObject } from '@/page-layout/dashboard-filters/utils/getDashboardFilterBindingFilteredFieldOnObject';
import { RelationType } from '~/generated-metadata/graphql';

const OPPORTUNITY_ID = 'opportunity-object-id';
const COMPANY_ID = 'company-object-id';

const closeDateField = {
  id: 'close-date',
  objectMetadataId: OPPORTUNITY_ID,
  isActive: true,
};
const companyCreatedAtField = {
  id: 'company-created-at',
  objectMetadataId: COMPANY_ID,
  isActive: true,
};
const companyField = {
  id: 'company',
  objectMetadataId: OPPORTUNITY_ID,
  isActive: true,
  relation: {
    type: RelationType.MANY_TO_ONE,
    sourceFieldMetadata: { id: 'company', name: 'company' },
    targetFieldMetadata: { id: 'opportunities', name: 'opportunities' },
    sourceObjectMetadata: {
      id: OPPORTUNITY_ID,
      nameSingular: 'opportunity',
      namePlural: 'opportunities',
    },
    targetObjectMetadata: {
      id: COMPANY_ID,
      nameSingular: 'company',
      namePlural: 'companies',
    },
  },
};

const fieldMetadataItemByIdMap = new Map(
  [closeDateField, companyCreatedAtField, companyField].map((field) => [
    field.id,
    field,
  ]),
);

describe('getDashboardFilterBindingFilteredFieldOnObject', () => {
  it('returns the bound field when it is on the object', () => {
    expect(
      getDashboardFilterBindingFilteredFieldOnObject({
        bindingField: { fieldMetadataId: 'close-date' },
        objectMetadataId: OPPORTUNITY_ID,
        fieldMetadataItemByIdMap,
      }),
    ).toBe(closeDateField);
  });

  it('returns nothing when the bound field is on another object', () => {
    expect(
      getDashboardFilterBindingFilteredFieldOnObject({
        bindingField: { fieldMetadataId: 'company-created-at' },
        objectMetadataId: OPPORTUNITY_ID,
        fieldMetadataItemByIdMap,
      }),
    ).toBeUndefined();
  });

  it('returns the related field when the relation is on the object', () => {
    expect(
      getDashboardFilterBindingFilteredFieldOnObject({
        bindingField: {
          fieldMetadataId: 'company',
          relationTargetFieldMetadataId: 'company-created-at',
        },
        objectMetadataId: OPPORTUNITY_ID,
        fieldMetadataItemByIdMap,
      }),
    ).toBe(companyCreatedAtField);
  });
});
