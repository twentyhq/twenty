import { AggregateOperations } from '@/types/AggregateOperations';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import {
  buildRecordExportColumnsFromSelection,
  mergeRecordExportSelections,
  type RecordExportSelectedField,
  type RecordExportSelection,
} from '@/utils/csv/buildRecordExportColumnsFromSelection';
import { isDefined } from '@/utils/validation/isDefined';

const selection = ({
  fieldName,
  selections = [],
  responseKey,
}: {
  fieldName: string;
  selections?: RecordExportSelection[];
  responseKey?: string;
}): RecordExportSelection => ({
  fieldName,
  selections,
  ...(isDefined(responseKey) && { responseKey }),
});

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
    label: 'Account Owner',
    findTargetField: () => undefined,
  },
};

const opportunityFields: Record<string, RecordExportSelectedField> = {
  id: { kind: 'field', name: 'id', label: 'Id', type: FieldMetadataType.UUID },
  name: {
    kind: 'field',
    name: 'name',
    label: 'Name',
    type: FieldMetadataType.TEXT,
  },
  company: {
    kind: 'manyToOneRelation',
    label: 'Company',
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
  avatarFile: {
    kind: 'field',
    name: 'avatarFile',
    label: 'Avatar',
    type: FieldMetadataType.FILES,
  },
  picture: {
    kind: 'field',
    name: 'picture',
    label: 'Picture',
    type: FieldMetadataType.ICON,
  },
  companyId: { kind: 'joinColumn', relationFieldLabel: 'Company' },
  company: {
    kind: 'manyToOneRelation',
    label: 'Company',
    findTargetField: (gqlFieldName) => companyFields[gqlFieldName],
  },
  opportunities: { kind: 'unsupported', label: 'Opportunities' },
  pointOfContactForOpportunities: {
    kind: 'oneToManyRelation',
    label: 'Deals',
    findTargetField: (gqlFieldName) => opportunityFields[gqlFieldName],
    findAggregate: (aggregateGqlFieldName) =>
      ({
        totalCount: {
          aggregateOperation: AggregateOperations.COUNT,
          label: 'Count all',
          type: FieldMetadataType.NUMBER,
        },
        sumAmountAmountMicros: {
          aggregateOperation: AggregateOperations.SUM,
          label: 'Sum of Amount',
          type: FieldMetadataType.CURRENCY,
        },
      })[aggregateGqlFieldName],
  },
};

const buildColumns = (selections: RecordExportSelection[]) =>
  buildRecordExportColumnsFromSelection({
    selections,
    findField: (gqlFieldName) => personFields[gqlFieldName],
  });

describe('buildRecordExportColumnsFromSelection', () => {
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

  it('exports the aggregates of related records as summary columns', () => {
    expect(
      buildColumns([
        selection({
          fieldName: 'pointOfContactForOpportunities',
          responseKey: 'deals_abc',
          selections: [
            selection({ fieldName: 'totalCount' }),
            selection({ fieldName: 'sumAmountAmountMicros' }),
          ],
        }),
      ]).slice(1),
    ).toEqual([
      {
        fieldName: 'totalCount',
        label: 'Deals › Count all',
        type: FieldMetadataType.NUMBER,
        relationFieldName: 'deals_abc',
        aggregateOperation: AggregateOperations.COUNT,
      },
      {
        fieldName: 'sumAmountAmountMicros',
        label: 'Deals › Sum of Amount',
        type: FieldMetadataType.CURRENCY,
        relationFieldName: 'deals_abc',
        aggregateOperation: AggregateOperations.SUM,
      },
    ]);
  });

  it('exports the edges of related records as list columns, with totalCount as its own column', () => {
    expect(
      buildColumns([
        selection({
          fieldName: 'pointOfContactForOpportunities',
          responseKey: 'deals_abc',
          selections: [
            selection({ fieldName: 'totalCount' }),
            selection({
              fieldName: 'edges',
              selections: [
                selection({
                  fieldName: 'node',
                  selections: [selection({ fieldName: 'name' })],
                }),
              ],
            }),
          ],
        }),
      ]).slice(1),
    ).toEqual([
      {
        fieldName: 'name',
        label: 'Deals › Name',
        type: FieldMetadataType.TEXT,
        relationFieldName: 'deals_abc',
        isRelatedRecordList: true,
      },
      {
        fieldName: 'totalCount',
        label: 'Deals › Count all',
        type: FieldMetadataType.NUMBER,
        relationFieldName: 'deals_abc',
        aggregateOperation: AggregateOperations.COUNT,
      },
    ]);
  });

  it('exports the ids of related records as a list column', () => {
    expect(
      buildColumns([
        selection({
          fieldName: 'pointOfContactForOpportunities',
          selections: [
            selection({
              fieldName: 'edges',
              selections: [
                selection({
                  fieldName: 'node',
                  selections: [selection({ fieldName: 'id' })],
                }),
              ],
            }),
          ],
        }),
      ])
        .slice(1)
        .map(({ label }) => label),
    ).toEqual(['Deals › Id']);
  });

  it('keeps two selections of one relation with different arguments apart', () => {
    expect(
      buildColumns([
        selection({
          fieldName: 'pointOfContactForOpportunities',
          responseKey: 'deals_open',
          selections: [selection({ fieldName: 'totalCount' })],
        }),
        selection({
          fieldName: 'pointOfContactForOpportunities',
          responseKey: 'deals_won',
          selections: [selection({ fieldName: 'totalCount' })],
        }),
      ])
        .slice(1)
        .map(({ relationFieldName }) => relationFieldName),
    ).toEqual(['deals_open', 'deals_won']);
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

  it('exports a files field whole, whatever it selects of each file', () => {
    expect(
      buildColumns([
        selection({
          fieldName: 'avatarFile',
          selections: [selection({ fieldName: 'fileId' })],
        }),
      ]).slice(1),
    ).toEqual([
      {
        fieldName: 'avatarFile',
        label: 'Avatar',
        type: FieldMetadataType.FILES,
      },
    ]);
  });

  it('exports an icon field whole, whatever it selects of its value', () => {
    expect(
      buildColumns([
        selection({
          fieldName: 'picture',
          selections: [
            selection({ fieldName: 'emoji' }),
            selection({
              fieldName: 'files',
              selections: [selection({ fieldName: 'url' })],
            }),
          ],
        }),
      ]).slice(1),
    ).toEqual([
      {
        fieldName: 'picture',
        label: 'Picture',
        type: FieldMetadataType.ICON,
      },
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
          fieldName: 'pointOfContactForOpportunities',
          selections: [selection({ fieldName: 'maxAmountAmountMicros' })],
        }),
      ],
      'is not an aggregate of',
    ],
    [
      [selection({ fieldName: 'pointOfContactForOpportunities' })],
      'needs its edges or at least one aggregate',
    ],
    [
      [
        selection({
          fieldName: 'pointOfContactForOpportunities',
          selections: [
            selection({
              fieldName: 'edges',
              selections: [
                selection({
                  fieldName: 'node',
                  selections: [
                    selection({
                      fieldName: 'company',
                      selections: [selection({ fieldName: 'name' })],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
      'not their relations',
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
          selections: [selection({ fieldName: 'unknown' })],
        }),
      ],
      'is not a sub-field of',
    ],
    [
      [
        selection({
          fieldName: 'avatarFile',
          selections: [selection({ fieldName: 'name' })],
        }),
      ],
      'is not a sub-field of',
    ],
  ])('rejects a selection it cannot export', (selections, message) => {
    expect(() => buildColumns(selections)).toThrow(message);
  });
});

describe('mergeRecordExportSelections', () => {
  it('merges a field selected twice where it first appears, with every sub-selection', () => {
    expect(
      mergeRecordExportSelections([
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
      ]),
    ).toEqual([
      selection({
        fieldName: 'name',
        selections: [
          selection({ fieldName: 'lastName' }),
          selection({ fieldName: 'firstName' }),
        ],
      }),
      selection({ fieldName: 'city' }),
    ]);
  });
});
