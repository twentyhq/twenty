import { FieldMetadataType, ViewSortDirection } from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { computeViewSortsOrderBy } from 'src/engine/metadata-modules/view/utils/compute-view-sorts-order-by.util';

const personNameField = getFlatFieldMetadataMock({
  id: 'person-name-field-id',
  universalIdentifier: 'person-name-field',
  objectMetadataId: 'person-object-id',
  type: FieldMetadataType.TEXT,
  name: 'jobTitle',
});

const personCompanyField = getFlatFieldMetadataMock({
  id: 'person-company-field-id',
  universalIdentifier: 'person-company-field',
  objectMetadataId: 'person-object-id',
  type: FieldMetadataType.RELATION,
  name: 'company',
  relationTargetObjectMetadataId: 'company-object-id',
});

const companyEmployeesField = getFlatFieldMetadataMock({
  id: 'company-employees-field-id',
  universalIdentifier: 'company-employees-field',
  objectMetadataId: 'company-object-id',
  type: FieldMetadataType.NUMBER,
  name: 'employees',
});

const companyAddressField = getFlatFieldMetadataMock({
  id: 'company-address-field-id',
  universalIdentifier: 'company-address-field',
  objectMetadataId: 'company-object-id',
  type: FieldMetadataType.ADDRESS,
  name: 'address',
});

const personFullNameField = getFlatFieldMetadataMock({
  id: 'person-full-name-field-id',
  universalIdentifier: 'person-full-name-field',
  objectMetadataId: 'person-object-id',
  type: FieldMetadataType.FULL_NAME,
  name: 'name',
});

const personPositionField = getFlatFieldMetadataMock({
  id: 'person-position-field-id',
  universalIdentifier: 'person-position-field',
  objectMetadataId: 'person-object-id',
  type: FieldMetadataType.POSITION,
  name: 'position',
});

const companyNameField = getFlatFieldMetadataMock({
  id: 'company-name-field-id',
  universalIdentifier: 'company-name-field',
  objectMetadataId: 'company-object-id',
  type: FieldMetadataType.TEXT,
  name: 'name',
});

const flatFieldMetadataMaps = [
  personNameField,
  personCompanyField,
  personFullNameField,
  personPositionField,
  companyEmployeesField,
  companyAddressField,
  companyNameField,
].reduce<FlatEntityMaps<FlatFieldMetadata>>(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

const personObject = getFlatObjectMetadataMock({
  id: 'person-object-id',
  universalIdentifier: 'person-object',
  fieldIds: [personNameField.id, personCompanyField.id, personFullNameField.id],
  isRemote: false,
});

const companyObject = getFlatObjectMetadataMock({
  id: 'company-object-id',
  universalIdentifier: 'company-object',
  fieldIds: [
    companyEmployeesField.id,
    companyAddressField.id,
    companyNameField.id,
  ],
  labelIdentifierFieldMetadataId: companyNameField.id,
});

const flatObjectMetadataMaps = [personObject, companyObject].reduce<
  FlatEntityMaps<FlatObjectMetadata>
>(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

const computeOrderBy = ({
  viewSorts,
  flatObjectMetadata = personObject,
}: {
  viewSorts: Parameters<typeof computeViewSortsOrderBy>[0]['viewSorts'];
  flatObjectMetadata?: Pick<FlatObjectMetadata, 'fieldIds' | 'isRemote'>;
}) =>
  computeViewSortsOrderBy({
    viewSorts,
    flatObjectMetadata,
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  });

describe('computeViewSortsOrderBy', () => {
  it('orders by the sorted field itself, empty values last', () => {
    expect(
      computeOrderBy({
        viewSorts: [
          {
            fieldMetadataId: personNameField.id,
            direction: ViewSortDirection.ASC,
            subFieldName: null,
            relationTargetFieldMetadataId: null,
          },
        ],
      }),
    ).toEqual([{ jobTitle: 'AscNullsLast' }]);
  });

  it('orders a composite field by its sub-fields', () => {
    expect(
      computeOrderBy({
        viewSorts: [
          {
            fieldMetadataId: personFullNameField.id,
            direction: ViewSortDirection.ASC,
            subFieldName: null,
            relationTargetFieldMetadataId: null,
          },
        ],
      }),
    ).toEqual([
      { name: { firstName: 'AscNullsLast' } },
      { name: { lastName: 'AscNullsLast' } },
    ]);
  });

  it('orders a relation without a target by the related record label', () => {
    expect(
      computeOrderBy({
        viewSorts: [
          {
            fieldMetadataId: personCompanyField.id,
            direction: ViewSortDirection.DESC,
            subFieldName: null,
            relationTargetFieldMetadataId: null,
          },
        ],
      }),
    ).toEqual([{ company: { name: 'DescNullsLast' } }]);
  });

  it('orders by a scalar field of the related record', () => {
    expect(
      computeOrderBy({
        viewSorts: [
          {
            fieldMetadataId: personCompanyField.id,
            direction: ViewSortDirection.DESC,
            subFieldName: null,
            relationTargetFieldMetadataId: companyEmployeesField.id,
          },
        ],
      }),
    ).toEqual([{ company: { employees: 'DescNullsLast' } }]);
  });

  it('orders by the selected sub-field of a composite field of the related record', () => {
    expect(
      computeOrderBy({
        viewSorts: [
          {
            fieldMetadataId: personCompanyField.id,
            direction: ViewSortDirection.ASC,
            subFieldName: 'addressCountry',
            relationTargetFieldMetadataId: companyAddressField.id,
          },
        ],
      }),
    ).toEqual([{ company: { address: { addressCountry: 'AscNullsLast' } } }]);
  });

  it('keeps manual order last for objects that have a position', () => {
    expect(
      computeOrderBy({
        viewSorts: [],
        flatObjectMetadata: {
          fieldIds: [personNameField.id, personPositionField.id],
          isRemote: false,
        },
      }),
    ).toEqual([{ position: 'AscNullsFirst' }]);
  });

  it('skips a sort whose field no longer exists', () => {
    expect(
      computeOrderBy({
        viewSorts: [
          {
            fieldMetadataId: 'deleted-field-id',
            direction: ViewSortDirection.ASC,
            subFieldName: null,
            relationTargetFieldMetadataId: null,
          },
        ],
      }),
    ).toEqual([]);
  });
});
