import { FieldMetadataType } from 'twenty-shared/types';

import { buildRecordExportSelectedFields } from 'src/engine/core-modules/record-export/utils/build-record-export-selected-fields.util';

describe('buildRecordExportSelectedFields', () => {
  it('selects own fields at the root and lookup fields under their relation', () => {
    expect(
      buildRecordExportSelectedFields([
        { fieldName: 'id', label: 'Id', type: FieldMetadataType.UUID },
        {
          fieldName: 'name',
          label: 'Name / First Name',
          type: FieldMetadataType.FULL_NAME,
          subFieldName: 'firstName',
        },
        {
          fieldName: 'name',
          label: 'Name / Last Name',
          type: FieldMetadataType.FULL_NAME,
          subFieldName: 'lastName',
        },
        {
          fieldName: 'name',
          label: 'Company › Name',
          type: FieldMetadataType.TEXT,
          relationFieldName: 'company',
        },
        {
          fieldName: 'address',
          label: 'Company › Address / City',
          type: FieldMetadataType.ADDRESS,
          subFieldName: 'addressCity',
          relationFieldName: 'company',
        },
      ]),
    ).toEqual({
      fields: { id: true, name: { firstName: true, lastName: true } },
      aggregates: [],
      relations: {
        company: {
          fieldName: 'company',
          selectedFields: {
            fields: { name: true, address: { addressCity: true } },
            aggregates: [],
            relations: {},
          },
        },
      },
    });
  });
});
