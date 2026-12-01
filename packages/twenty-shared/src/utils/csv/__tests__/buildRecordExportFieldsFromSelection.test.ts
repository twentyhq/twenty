import { FieldMetadataType } from '@/types/FieldMetadataType';
import { buildRecordExportColumns } from '@/utils/csv/buildRecordExportColumns';
import {
  buildRecordExportFieldsFromSelection,
  type RecordExportSelectedField,
  type RecordExportSelection,
} from '@/utils/csv/buildRecordExportFieldsFromSelection';

const selection = ({
  fieldName,
  selections = [],
}: {
  fieldName: string;
  selections?: RecordExportSelection[];
}): RecordExportSelection => ({ fieldName, selections });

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
  companyId: { kind: 'joinColumn', relationFieldLabel: 'Company' },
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
        selection({ fieldName: '__typename' }),
        selection({ fieldName: 'id' }),
        selection({ fieldName: 'city' }),
        selection({
          fieldName: 'company',
          selections: [
            selection({ fieldName: '__typename' }),
            selection({
              fieldName: 'address',
              selections: [selection({ fieldName: 'addressCity' })],
            }),
            selection({ fieldName: 'name' }),
          ],
        }),
        selection({
          fieldName: 'name',
          selections: [selection({ fieldName: 'lastName' })],
        }),
        selection({ fieldName: 'companyId' }),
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
    expect(buildColumns([selection({ fieldName: 'name' })]).slice(1)).toEqual([
      expect.objectContaining({ subFieldName: 'firstName' }),
      expect.objectContaining({ subFieldName: 'lastName' }),
    ]);
  });

  it('exports a field selected more than once, through aliases, as one set of columns', () => {
    expect(
      buildColumns([
        selection({ fieldName: 'city' }),
        selection({
          fieldName: 'name',
          selections: [selection({ fieldName: 'lastName' })],
        }),
        selection({ fieldName: 'city' }),
        selection({
          fieldName: 'name',
          selections: [
            selection({ fieldName: 'lastName' }),
            selection({ fieldName: 'firstName' }),
          ],
        }),
      ])
        .slice(1)
        .map(({ label }) => label),
    ).toEqual(['City', 'Name / Last Name', 'Name / First Name']);
  });

  it('orders composite sub-field columns as the query selects them', () => {
    expect(
      buildColumns([
        selection({
          fieldName: 'name',
          selections: [
            selection({ fieldName: 'lastName' }),
            selection({ fieldName: 'firstName' }),
          ],
        }),
      ]).slice(1),
    ).toEqual([
      expect.objectContaining({ subFieldName: 'lastName' }),
      expect.objectContaining({ subFieldName: 'firstName' }),
    ]);
  });

  it.each([
    [
      [selection({ fieldName: 'unknown' })],
      'is not a field of the exported records',
    ],
    [
      [
        selection({
          fieldName: 'opportunities',
          selections: [selection({ fieldName: 'name' })],
        }),
      ],
      'cannot be exported yet',
    ],
    [
      [
        selection({
          fieldName: 'company',
          selections: [
            selection({
              fieldName: 'accountOwner',
              selections: [selection({ fieldName: 'name' })],
            }),
          ],
        }),
      ],
      'not their relations',
    ],
    [
      [
        selection({
          fieldName: 'company',
          selections: [selection({ fieldName: '__typename' })],
        }),
      ],
      'needs at least one field of its related record',
    ],
    [
      [
        selection({
          fieldName: 'name',
          selections: [selection({ fieldName: 'constructor' })],
        }),
      ],
      'is not a sub-field of',
    ],
    [
      [
        selection({
          fieldName: 'city',
          selections: [selection({ fieldName: 'bogus' })],
        }),
      ],
      'is not a sub-field of',
    ],
  ])('rejects a selection it cannot export', (selections, message) => {
    expect(() => buildColumns(selections)).toThrow(message);
  });
});
