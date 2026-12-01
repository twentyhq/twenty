import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';

import { buildRecordExportColumns } from '@/utils/csv/buildRecordExportColumns';

const idColumn = { fieldName: 'id', label: 'Id', type: FieldMetadataType.UUID };

describe('buildRecordExportColumns', () => {
  it('keeps Id first and includes it only once', () => {
    expect(buildRecordExportColumns([])).toEqual([idColumn]);
    expect(
      buildRecordExportColumns([
        {
          type: FieldMetadataType.TEXT,
          name: 'city',
          label: 'City',
        },
        {
          type: FieldMetadataType.UUID,
          name: 'id',
          label: 'Record Id',
        },
      ]),
    ).toEqual([
      idColumn,
      { fieldName: 'city', label: 'City', type: FieldMetadataType.TEXT },
    ]);
  });

  it('expands composite fields in display order and preserves their label', () => {
    expect(
      buildRecordExportColumns([
        {
          type: FieldMetadataType.FULL_NAME,
          name: 'name',
          label: 'Nom',
        },
        {
          type: FieldMetadataType.CURRENCY,
          name: 'salary',
          label: 'Salary',
        },
      ]),
    ).toEqual([
      idColumn,
      {
        fieldName: 'name',
        label: 'Nom / First Name',
        type: FieldMetadataType.FULL_NAME,
        subFieldName: 'firstName',
      },
      {
        fieldName: 'name',
        label: 'Nom / Last Name',
        type: FieldMetadataType.FULL_NAME,
        subFieldName: 'lastName',
      },
      {
        fieldName: 'salary',
        label: 'Salary / Amount',
        type: FieldMetadataType.CURRENCY,
        subFieldName: 'amountMicros',
      },
      {
        fieldName: 'salary',
        label: 'Salary / Currency',
        type: FieldMetadataType.CURRENCY,
        subFieldName: 'currencyCode',
      },
    ]);
  });

  it.each([FieldMetadataType.RELATION, FieldMetadataType.MORPH_RELATION])(
    'exports the foreign key only for a many-to-one %s',
    (type) => {
      expect(
        buildRecordExportColumns([
          {
            type,
            name: 'company',
            label: 'Company',
            relationType: RelationType.MANY_TO_ONE,
          },
          {
            type,
            name: 'opportunities',
            label: 'Opportunities',
            relationType: RelationType.ONE_TO_MANY,
          },
        ]),
      ).toEqual([
        idColumn,
        {
          fieldName: 'companyId',
          label: 'Company Id',
          type: FieldMetadataType.UUID,
        },
      ]);
    },
  );

  it('reads a field of the related record, including its id and sub-fields', () => {
    expect(
      buildRecordExportColumns([
        {
          type: FieldMetadataType.UUID,
          name: 'id',
          label: 'Company › Id',
          relationFieldName: 'company',
        },
        {
          type: FieldMetadataType.LINKS,
          name: 'domainName',
          label: 'Company › Domain',
          relationFieldName: 'company',
        },
      ]),
    ).toEqual([
      idColumn,
      {
        fieldName: 'id',
        label: 'Company › Id',
        type: FieldMetadataType.UUID,
        relationFieldName: 'company',
      },
      {
        fieldName: 'domainName',
        label: 'Company › Domain / Link Label',
        type: FieldMetadataType.LINKS,
        subFieldName: 'primaryLinkLabel',
        relationFieldName: 'company',
      },
      {
        fieldName: 'domainName',
        label: 'Company › Domain / Link URL',
        type: FieldMetadataType.LINKS,
        subFieldName: 'primaryLinkUrl',
        relationFieldName: 'company',
      },
      {
        fieldName: 'domainName',
        label: 'Company › Domain / Secondary Links',
        type: FieldMetadataType.LINKS,
        subFieldName: 'secondaryLinks',
        relationFieldName: 'company',
      },
    ]);
  });
});
