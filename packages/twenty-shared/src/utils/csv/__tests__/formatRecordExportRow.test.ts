import { AggregateOperations } from '@/types/AggregateOperations';
import { FieldMetadataType } from '@/types/FieldMetadataType';

import { type RecordExportColumn } from '@/types/RecordExportColumn';
import { buildRecordExportColumns } from '@/utils/csv/buildRecordExportColumns';
import { formatRecordExportRow } from '@/utils/csv/formatRecordExportRow';
import { isDefined } from '@/utils/validation/isDefined';

describe('formatRecordExportRow', () => {
  const column = ({
    fieldName,
    type = FieldMetadataType.TEXT,
    subFieldName,
  }: {
    fieldName: string;
    type?: FieldMetadataType;
    subFieldName?: string;
  }): RecordExportColumn => ({
    fieldName,
    label: fieldName,
    type,
    subFieldName,
  });

  it('escapes multiline text, quotes, arrays and JSON, while preserving empty cells', () => {
    expect(
      formatRecordExportRow({
        columns: [
          column({ fieldName: 'name' }),
          column({ fieldName: 'tags', type: FieldMetadataType.MULTI_SELECT }),
          column({ fieldName: 'json', type: FieldMetadataType.RAW_JSON }),
          column({ fieldName: 'empty' }),
        ],
        record: {
          name: 'Ada, "Lovelace"\nLondon',
          tags: ['A', 'B'],
          json: { key: 'value' },
          empty: null,
        },
      }),
    ).toBe(
      '"Ada, ""Lovelace""\nLondon","[""A"",""B""]","{""key"":""value""}",\n',
    );
  });

  it.each(['=SUM(1)', '+SUM(A1:A10)', '-cmd', '@cmd', '\tcmd', '\rcmd'])(
    'protects formula-like cell values: %j',
    (text) => {
      const escapedText = text.includes('\r')
        ? `"\u200D${text}"`
        : `\u200D${text}`;

      expect(
        formatRecordExportRow({
          columns: [column({ fieldName: 'text' })],
          record: { text },
        }),
      ).toBe(`${escapedText}\n`);
    },
  );

  it('preserves raw arrays, empty arrays, and file metadata as JSON cells', () => {
    expect(
      formatRecordExportRow({
        columns: [
          column({ fieldName: 'tags', type: FieldMetadataType.MULTI_SELECT }),
          column({ fieldName: 'skills', type: FieldMetadataType.ARRAY }),
          column({ fieldName: 'files', type: FieldMetadataType.FILES }),
        ],
        record: {
          tags: [],
          skills: ['TypeScript', 'React'],
          files: [{ name: 'report.csv' }],
        },
      }),
    ).toBe('[],"[""TypeScript"",""React""]","[{""name"":""report.csv""}]"\n');
  });

  it('keeps composite columns aligned when the first record is empty and later keys are reordered', () => {
    const columns = buildRecordExportColumns([
      { name: 'name', label: 'Name', type: FieldMetadataType.FULL_NAME },
    ]);

    expect(
      formatRecordExportRow({ columns, record: { id: '1', name: null } }),
    ).toBe('1,,\n');
    expect(
      formatRecordExportRow({
        columns,
        record: {
          id: '2',
          name: {
            lastName: 'Lovelace',
            __typename: 'FullName',
            firstName: 'Ada',
          },
        },
      }),
    ).toBe('2,Ada,Lovelace\n');
  });

  it('protects formula strings including composite values without converting negative numbers to text', () => {
    expect(
      formatRecordExportRow({
        columns: [
          column({ fieldName: 'text' }),
          column({
            fieldName: 'name',
            type: FieldMetadataType.FULL_NAME,
            subFieldName: 'firstName',
          }),
          column({ fieldName: 'number', type: FieldMetadataType.NUMBER }),
        ],
        record: {
          text: '=SUM(1)',
          name: { firstName: '+cmd' },
          number: -12,
        },
      }),
    ).toBe('\u200D=SUM(1),\u200D+cmd,-12\n');
  });

  it('exports currency amounts and null composites consistently across batches', () => {
    const columns = [
      column({
        fieldName: 'amount',
        type: FieldMetadataType.CURRENCY,
        subFieldName: 'amountMicros',
      }),
      column({
        fieldName: 'amount',
        type: FieldMetadataType.CURRENCY,
        subFieldName: 'currencyCode',
      }),
    ];
    expect(formatRecordExportRow({ columns, record: { amount: null } })).toBe(
      ',\n',
    );
    expect(
      formatRecordExportRow({
        columns,
        record: {
          amount: { amountMicros: '-1234567', currencyCode: 'EUR' },
        },
      }),
    ).toBe('-1.234567,EUR\n');
  });

  it.each([
    [null, '\n'],
    [undefined, '\n'],
    [0, '0\n'],
    [1500000, '1.5\n'],
  ])(
    'exports currency amount %s without treating a missing amount as zero',
    (amountMicros, expected) => {
      expect(
        formatRecordExportRow({
          columns: [
            column({
              fieldName: 'amount',
              type: FieldMetadataType.CURRENCY,
              subFieldName: 'amountMicros',
            }),
          ],
          record: { amount: { amountMicros } },
        }),
      ).toBe(expected);
    },
  );

  it('preserves a JSON string as JSON rather than plain text', () => {
    expect(
      formatRecordExportRow({
        columns: [
          column({ fieldName: 'json', type: FieldMetadataType.RAW_JSON }),
        ],
        record: { json: 'hello' },
      }),
    ).toBe('"""hello"""\n');
  });
  it('serializes native database dates without introducing JSON quotes into CSV cells', () => {
    expect(
      formatRecordExportRow({
        columns: [
          column({ fieldName: 'createdAt', type: FieldMetadataType.DATE_TIME }),
          column({ fieldName: 'birthday', type: FieldMetadataType.DATE }),
          column({ fieldName: 'dateString', type: FieldMetadataType.DATE }),
        ],
        record: {
          createdAt: new Date('2026-01-02T03:04:05.000Z'),
          birthday: new Date('2000-01-02T00:00:00.000Z'),
          dateString: '2000-01-02',
        },
      }),
    ).toBe('2026-01-02T03:04:05.000Z,2000-01-02,2000-01-02\n');
  });

  it('reads a field of the related record and leaves the cell empty without one', () => {
    const columns: RecordExportColumn[] = [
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
    ];

    expect(
      formatRecordExportRow({
        columns,
        record: {
          company: { name: 'Acme', address: { addressCity: 'Paris' } },
        },
      }),
    ).toBe('Acme,Paris\n');
    expect(formatRecordExportRow({ columns, record: { company: null } })).toBe(
      ',\n',
    );
  });

  const dealsList = {
    relationFieldName: 'deals',
    isRelatedRecordList: true,
  } as const;
  const toConnection = (
    nodes: Record<string, unknown>[],
    totalCount?: number,
  ) => ({
    edges: nodes.map((node) => ({ node })),
    ...(isDefined(totalCount) && { totalCount }),
  });
  const dealNameColumn: RecordExportColumn = {
    fieldName: 'name',
    label: 'Deals › Name',
    type: FieldMetadataType.TEXT,
    ...dealsList,
  };
  const dealAmountColumn: RecordExportColumn = {
    fieldName: 'amount',
    label: 'Deals › Amount / Amount',
    type: FieldMetadataType.CURRENCY,
    subFieldName: 'amountMicros',
    ...dealsList,
  };

  it('joins the values of related records and counts the ones the server left out', () => {
    expect(
      formatRecordExportRow({
        columns: [dealNameColumn, dealAmountColumn],
        record: {
          deals: toConnection(
            [
              { name: 'Acme, renewal', amount: { amountMicros: 1500000 } },
              { name: '', amount: { amountMicros: null } },
              { name: 'Globex', amount: { amountMicros: 2000000 } },
            ],
            5,
          ),
        },
      }),
    ).toBe('"Acme, renewal; Globex; +2",1.5; 2; +2\n');
  });

  it('keeps each related record at the same position in every cell of its list', () => {
    expect(
      formatRecordExportRow({
        columns: [dealNameColumn, dealAmountColumn],
        record: {
          deals: toConnection(
            [
              { name: 'Acme', amount: { amountMicros: 1500000 } },
              { name: '', amount: { amountMicros: 3000000 } },
              { name: 'Globex', amount: { amountMicros: null } },
            ],
            3,
          ),
        },
      }),
    ).toBe('Acme; ; Globex,1.5; 3; \n');
  });

  it('leaves an empty array blank in a list cell', () => {
    expect(
      formatRecordExportRow({
        columns: [
          dealNameColumn,
          {
            fieldName: 'tags',
            label: 'Deals › Tags',
            type: FieldMetadataType.MULTI_SELECT,
            ...dealsList,
          },
        ],
        record: {
          deals: toConnection([
            { name: 'Acme', tags: [] },
            { name: 'Globex', tags: ['NEW'] },
          ]),
        },
      }),
    ).toBe('Acme; Globex,"; [""NEW""]"\n');
  });

  it('exports summary values raw, with currency sums in amounts rather than micros', () => {
    const summaryColumns: RecordExportColumn[] = [
      {
        fieldName: 'sumAmountAmountMicros',
        label: 'Deals › Sum of Amount',
        type: FieldMetadataType.CURRENCY,
        relationFieldName: 'deals',
        aggregateOperation: AggregateOperations.SUM,
      },
      {
        fieldName: 'totalCount',
        label: 'Deals › Count all',
        type: FieldMetadataType.NUMBER,
        relationFieldName: 'deals',
        aggregateOperation: AggregateOperations.COUNT,
      },
      {
        fieldName: 'countEmptyAmount',
        label: 'Deals › Count empty of Amount',
        type: FieldMetadataType.CURRENCY,
        relationFieldName: 'deals',
        aggregateOperation: AggregateOperations.COUNT_EMPTY,
      },
      {
        fieldName: 'percentageEmptyName',
        label: 'Deals › Percent empty of Name',
        type: FieldMetadataType.TEXT,
        relationFieldName: 'deals',
        aggregateOperation: AggregateOperations.PERCENTAGE_EMPTY,
      },
    ];

    expect(
      formatRecordExportRow({
        columns: summaryColumns,
        record: {
          deals: {
            sumAmountAmountMicros: '12500000000',
            totalCount: 3,
            countEmptyAmount: 2,
            percentageEmptyName: 0.25,
          },
        },
      }),
    ).toBe('12500,3,2,0.25\n');
    expect(formatRecordExportRow({ columns: summaryColumns, record: {} })).toBe(
      ',0,0,\n',
    );
  });
});
