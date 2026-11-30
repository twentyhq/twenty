import { FieldMetadataType } from '@/types/FieldMetadataType';
import { buildRecordExportColumns } from '@/utils/csv/buildRecordExportColumns';
import {
  buildRecordExportFieldsFromSelection,
  type RecordExportSelectedField,
  type RecordExportSelection,
} from '@/utils/csv/buildRecordExportFieldsFromSelection';

const selection = (
  fieldName: string,
  selections: RecordExportSelection[] = [],
): RecordExportSelection => ({ fieldName, selections });

const companyFields: Record<string, RecordExportSelectedField> = {
  name: {
    kind: 'field',
    name: 'name',
    label: 'Name',
    type: FieldMetadataType.TEXT,
  },
  address: {
    kind: 'field',
    name: 'address',
    label: 'Address',
    type: FieldMetadataType.ADDRESS,
  },
  accountOwner: {
    kind: 'manyToOneRelation',
    name: 'accountOwner',
    label: 'Account Owner',
    findTargetField: () => undefined,
  },
};

const personFields: Record<string, RecordExportSelectedField> = {
  id: { kind: 'field', name: 'id', label: 'Id', type: FieldMetadataType.UUID },
  name: {
    kind: 'field',
    name: 'name',
    label: 'Name',
    type: FieldMetadataType.FULL_NAME,
  },
  city: {
    kind: 'field',
    name: 'city',
    label: 'City',
    type: FieldMetadataType.TEXT,
  },
  companyId: { kind: 'joinColumn', label: 'Company Id' },
  company: {
    kind: 'manyToOneRelation',
    name: 'company',
    label: 'Company',
    findTargetField: (gqlFieldName) => companyFields[gqlFieldName],
  },
  opportunities: { kind: 'unsupported', label: 'Opportunities' },
};

const buildColumns = (selections: RecordExportSelection[]) =>
  buildRecordExportColumns(
    buildRecordExportFieldsFromSelection({
      selections,
      findField: (gqlFieldName) => personFields[gqlFieldName],
    }),
  );

describe('buildRecordExportFieldsFromSelection', () => {
  it('turns the selected fields into columns in selection order', () => {
    expect(
      buildColumns([
        selection('__typename'),
        selection('id'),
        selection('city'),
        selection('company', [
          selection('__typename'),
          selection('address', [selection('addressCity')]),
          selection('name'),
        ]),
        selection('name', [selection('lastName')]),
        selection('companyId'),
      ]),
    ).toEqual([
      { fieldName: 'id', label: 'Id', type: FieldMetadataType.UUID },
      { fieldName: 'city', label: 'City', type: FieldMetadataType.TEXT },
      {
        fieldName: 'address',
        label: 'Company › Address / City',
        type: FieldMetadataType.ADDRESS,
        subFieldName: 'addressCity',
        relationFieldName: 'company',
      },
      {
        fieldName: 'name',
        label: 'Company › Name',
        type: FieldMetadataType.TEXT,
        relationFieldName: 'company',
      },
      {
        fieldName: 'name',
        label: 'Name / Last Name',
        type: FieldMetadataType.FULL_NAME,
        subFieldName: 'lastName',
      },
      {
        fieldName: 'companyId',
        label: 'Company Id',
        type: FieldMetadataType.UUID,
      },
    ]);
  });

  it('exports every sub-field of a composite field selected without any', () => {
    expect(buildColumns([selection('name')]).slice(1)).toEqual([
      expect.objectContaining({ subFieldName: 'firstName' }),
      expect.objectContaining({ subFieldName: 'lastName' }),
    ]);
  });

  it.each([
    [[selection('unknown')], 'is not a field of the exported records'],
    [
      [selection('opportunities', [selection('name')])],
      'cannot be exported yet',
    ],
    [
      [selection('company', [selection('accountOwner', [selection('name')])])],
      'not their relations',
    ],
  ])('rejects a selection it cannot export', (selections, message) => {
    expect(() => buildColumns(selections)).toThrow(message);
  });
});
