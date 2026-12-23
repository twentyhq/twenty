import { FieldMetadataType } from '@/types/FieldMetadataType';
import { FirstDayOfTheWeek } from '@/types/FirstDayOfTheWeek';
import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { buildPageFilterRecordFilters } from '@/utils/pageLayout/buildPageFilterRecordFilters';

const closeDateBinding = {
  pageLayoutFilterId: 'period',
  fieldMetadataId: 'close-date',
  fieldType: FieldMetadataType.DATE,
  optionValues: null,
};
const createdAtBinding = {
  pageLayoutFilterId: 'period',
  fieldMetadataId: 'created-at',
  fieldType: FieldMetadataType.DATE_TIME,
  optionValues: null,
};

const buildFilters = ({
  binding = closeDateBinding,
  operand,
  value,
}: {
  binding?: Parameters<
    typeof buildPageFilterRecordFilters
  >[0]['bindings'][number];
  operand: ViewFilterOperand;
  value: string;
}) =>
  buildPageFilterRecordFilters({
    bindings: [binding],
    values: [{ pageLayoutFilterId: 'period', operand, value }],
    timeZone: 'Asia/Kolkata',
    firstDayOfTheWeek: FirstDayOfTheWeek.MONDAY,
  });

describe('buildPageFilterRecordFilters', () => {
  it('filters the bound field with the operand and value of its page filter', () => {
    expect(
      buildFilters({ operand: ViewFilterOperand.IS_IN_FUTURE, value: '' }),
    ).toEqual([
      {
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_IN_FUTURE,
        value: '',
      },
    ]);
  });

  it('applies nothing for a binding whose page filter has no value', () => {
    expect(
      buildPageFilterRecordFilters({
        bindings: [closeDateBinding],
        values: [
          {
            pageLayoutFilterId: 'owner',
            operand: ViewFilterOperand.IS_TODAY,
            value: '',
          },
        ],
        timeZone: 'Asia/Kolkata',
        firstDayOfTheWeek: FirstDayOfTheWeek.MONDAY,
      }),
    ).toEqual([]);
  });

  it.each([
    ViewFilterOperand.IS,
    ViewFilterOperand.IS_AFTER,
    ViewFilterOperand.IS_BEFORE,
  ])('applies nothing when %s has an empty value', (operand) => {
    expect(buildFilters({ operand, value: '' })).toEqual([]);
  });

  it.each(['PAST_30_DAY;;Pacific/Kiritimati;;SUNDAY;;', 'PAST_30_DAY'])(
    'resolves the relative date %s in the time zone and week start of the viewer',
    (value) => {
      expect(
        buildFilters({ operand: ViewFilterOperand.IS_RELATIVE, value }),
      ).toEqual([
        {
          fieldMetadataId: 'close-date',
          operand: ViewFilterOperand.IS_RELATIVE,
          value: 'PAST_30_DAY;;Asia/Kolkata;;MONDAY;;',
        },
      ]);
    },
  );

  it('keeps the current period of a relative date', () => {
    expect(
      buildFilters({
        operand: ViewFilterOperand.IS_RELATIVE,
        value: 'THIS_1_WEEK;;Pacific/Kiritimati;;SUNDAY;;',
      }),
    ).toEqual([
      {
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_RELATIVE,
        value: 'THIS_1_WEEK;;Asia/Kolkata;;MONDAY;;',
      },
    ]);
  });

  it('starts a day boundary at midnight in the time zone for a date and time field', () => {
    expect(
      buildFilters({
        binding: createdAtBinding,
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-31',
      }),
    ).toEqual([
      {
        fieldMetadataId: 'created-at',
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-30T18:30:00Z',
      },
    ]);
  });

  it('uses the day in the time zone when a time boundary filters a date field', () => {
    expect(
      buildFilters({
        operand: ViewFilterOperand.IS_AFTER,
        value: '2026-12-30T20:00:00Z',
      }),
    ).toEqual([
      {
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_AFTER,
        value: '2026-12-31',
      },
    ]);
  });

  it('keeps a boundary that already matches the field as is', () => {
    expect(
      buildFilters({
        operand: ViewFilterOperand.IS_AFTER,
        value: '2026-12-01',
      }),
    ).toEqual([
      {
        fieldMetadataId: 'close-date',
        operand: ViewFilterOperand.IS_AFTER,
        value: '2026-12-01',
      },
    ]);
    expect(
      buildFilters({
        binding: createdAtBinding,
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-30T20:00:00Z',
      }),
    ).toEqual([
      {
        fieldMetadataId: 'created-at',
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-30T20:00:00Z',
      },
    ]);
  });

  it('filters the field of the related record when the binding goes through a relation', () => {
    expect(
      buildFilters({
        binding: {
          pageLayoutFilterId: 'period',
          fieldMetadataId: 'company',
          relationTargetFieldMetadataId: 'company-created-at',
          fieldType: FieldMetadataType.DATE_TIME,
          optionValues: null,
        },
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-31',
      }),
    ).toEqual([
      {
        fieldMetadataId: 'company',
        relationTargetFieldMetadataId: 'company-created-at',
        operand: ViewFilterOperand.IS_BEFORE,
        value: '2026-12-30T18:30:00Z',
      },
    ]);
  });

  it('filters the workspace member of an actor field such as Created by', () => {
    const value = JSON.stringify({
      isCurrentWorkspaceMemberSelected: true,
      selectedRecordIds: [],
    });

    expect(
      buildFilters({
        binding: {
          pageLayoutFilterId: 'period',
          fieldMetadataId: 'created-by',
          subFieldName: 'workspaceMemberId',
          fieldType: FieldMetadataType.ACTOR,
          optionValues: null,
        },
        operand: ViewFilterOperand.IS,
        value,
      }),
    ).toEqual([
      {
        fieldMetadataId: 'created-by',
        subFieldName: 'workspaceMemberId',
        operand: ViewFilterOperand.IS,
        value,
      },
    ]);
  });

  it.each([closeDateBinding, createdAtBinding])(
    'applies nothing for a boundary that has no date yet on $fieldMetadataId',
    (binding) => {
      expect(
        buildFilters({
          binding,
          operand: ViewFilterOperand.IS_AFTER,
          value: '',
        }),
      ).toEqual([]);
    },
  );

  it.each([
    [FieldMetadataType.SELECT, ViewFilterOperand.IS, ViewFilterOperand.IS],
    [
      FieldMetadataType.SELECT,
      ViewFilterOperand.IS_NOT,
      ViewFilterOperand.IS_NOT,
    ],
    [
      FieldMetadataType.MULTI_SELECT,
      ViewFilterOperand.IS,
      ViewFilterOperand.CONTAINS,
    ],
    [
      FieldMetadataType.MULTI_SELECT,
      ViewFilterOperand.IS_NOT,
      ViewFilterOperand.DOES_NOT_CONTAIN,
    ],
  ])(
    'filters a %s field for a select page filter set to %s with %s',
    (fieldType, operand, expectedOperand) => {
      expect(
        buildFilters({
          binding: {
            pageLayoutFilterId: 'period',
            fieldMetadataId: 'stage',
            fieldType,
            optionValues: ['PROPOSAL', 'NEGOTIATION'],
          },
          operand,
          value: '["PROPOSAL","NEGOTIATION"]',
        }),
      ).toEqual([
        {
          fieldMetadataId: 'stage',
          operand: expectedOperand,
          value: '["PROPOSAL","NEGOTIATION"]',
        },
      ]);
    },
  );

  it('applies nothing for a select page filter with no option chosen', () => {
    expect(
      buildFilters({
        binding: {
          pageLayoutFilterId: 'period',
          fieldMetadataId: 'stage',
          fieldType: FieldMetadataType.MULTI_SELECT,
          optionValues: ['PROPOSAL'],
        },
        operand: ViewFilterOperand.IS,
        value: '[]',
      }),
    ).toEqual([]);
  });

  describe('with the option values of the bound field', () => {
    const stageBinding = {
      pageLayoutFilterId: 'period',
      fieldMetadataId: 'stage',
      fieldType: FieldMetadataType.SELECT,
      optionValues: ['PROPOSAL', 'CUSTOMER'],
    };

    it('drops options the field does not have', () => {
      expect(
        buildFilters({
          binding: stageBinding,
          operand: ViewFilterOperand.IS,
          value: '["EMAIL","PROPOSAL"]',
        }),
      ).toEqual([
        {
          fieldMetadataId: 'stage',
          operand: ViewFilterOperand.IS,
          value: '["PROPOSAL"]',
        },
      ]);
    });

    it('matches nothing when none of the chosen options exist', () => {
      expect(
        buildFilters({
          binding: stageBinding,
          operand: ViewFilterOperand.IS,
          value: '["EMAIL"]',
        }),
      ).toEqual([
        {
          fieldMetadataId: 'stage',
          operand: ViewFilterOperand.IS_EMPTY,
          value: '',
        },
        {
          fieldMetadataId: 'stage',
          operand: ViewFilterOperand.IS_NOT_EMPTY,
          value: '',
        },
      ]);
    });

    it('keeps the "No value" option', () => {
      expect(
        buildFilters({
          binding: stageBinding,
          operand: ViewFilterOperand.IS,
          value: '["","EMAIL"]',
        }),
      ).toEqual([
        {
          fieldMetadataId: 'stage',
          operand: ViewFilterOperand.IS,
          value: '[""]',
        },
      ]);
    });

    it('only leaves out empty values when none of the excluded options exist', () => {
      expect(
        buildFilters({
          binding: stageBinding,
          operand: ViewFilterOperand.IS_NOT,
          value: '["EMAIL"]',
        }),
      ).toEqual([
        {
          fieldMetadataId: 'stage',
          operand: ViewFilterOperand.IS_NOT_EMPTY,
          value: '',
        },
      ]);
    });

    it('excludes nothing on a multi-select field when none of the excluded options exist', () => {
      expect(
        buildFilters({
          binding: {
            ...stageBinding,
            fieldType: FieldMetadataType.MULTI_SELECT,
          },
          operand: ViewFilterOperand.IS_NOT,
          value: '["EMAIL"]',
        }),
      ).toEqual([]);
    });
  });

  describe('rating bindings', () => {
    const ratingBinding = {
      pageLayoutFilterId: 'period',
      fieldMetadataId: 'rating',
      fieldType: FieldMetadataType.RATING,
      optionValues: null,
    };

    it.each([
      [ViewFilterOperand.GREATER_THAN_OR_EQUAL, '3'],
      [ViewFilterOperand.LESS_THAN_OR_EQUAL, '10000'],
      [ViewFilterOperand.IS, '5'],
    ])('keeps %s %s when a rating score matches', (operand, value) => {
      expect(buildFilters({ binding: ratingBinding, operand, value })).toEqual([
        { fieldMetadataId: 'rating', operand, value },
      ]);
    });

    it.each([
      [ViewFilterOperand.GREATER_THAN_OR_EQUAL, '10000'],
      [ViewFilterOperand.LESS_THAN_OR_EQUAL, '0'],
      [ViewFilterOperand.IS, '3.5'],
    ])('matches nothing for %s %s', (operand, value) => {
      expect(buildFilters({ binding: ratingBinding, operand, value })).toEqual([
        {
          fieldMetadataId: 'rating',
          operand: ViewFilterOperand.IS_EMPTY,
          value: '',
        },
        {
          fieldMetadataId: 'rating',
          operand: ViewFilterOperand.IS_NOT_EMPTY,
          value: '',
        },
      ]);
    });
  });

  describe('phones bindings', () => {
    const phonesBinding = {
      pageLayoutFilterId: 'period',
      fieldMetadataId: 'phones',
      fieldType: FieldMetadataType.PHONES,
      optionValues: null,
    };

    it('keeps a value with a digit', () => {
      expect(
        buildFilters({
          binding: phonesBinding,
          operand: ViewFilterOperand.CONTAINS,
          value: '+33 6',
        }),
      ).toEqual([
        {
          fieldMetadataId: 'phones',
          operand: ViewFilterOperand.CONTAINS,
          value: '+33 6',
        },
      ]);
    });

    it('matches nothing for a value without a digit', () => {
      expect(
        buildFilters({
          binding: phonesBinding,
          operand: ViewFilterOperand.CONTAINS,
          value: 'acme',
        }),
      ).toEqual([
        {
          fieldMetadataId: 'phones',
          operand: ViewFilterOperand.IS_EMPTY,
          value: '',
        },
        {
          fieldMetadataId: 'phones',
          operand: ViewFilterOperand.IS_NOT_EMPTY,
          value: '',
        },
      ]);
    });
    it('keeps every record when excluding a value without a digit', () => {
      expect(
        buildFilters({
          binding: phonesBinding,
          operand: ViewFilterOperand.DOES_NOT_CONTAIN,
          value: 'acme',
        }),
      ).toEqual([]);
    });
  });
});
