import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { type ExpressionFieldDescriptor } from '@/types/ExpressionFieldDescriptor';
import { evaluateValidationRuleExpression } from '@/utils/validation-rule/evaluateValidationRuleExpression';

const NOW = '2026-09-23T10:00:00.000Z';

const FIELDS: ExpressionFieldDescriptor[] = [
  {
    name: 'stage',
    type: FieldMetadataType.SELECT,
    universalIdentifier: 'opportunity-stage',
  },
  {
    name: 'amount',
    type: FieldMetadataType.CURRENCY,
    universalIdentifier: 'opportunity-amount',
  },
  {
    name: 'tags',
    type: FieldMetadataType.MULTI_SELECT,
    universalIdentifier: 'opportunity-tags',
  },
  {
    name: 'closeDate',
    type: FieldMetadataType.DATE_TIME,
    universalIdentifier: 'opportunity-close-date',
  },
  {
    name: 'signedOn',
    type: FieldMetadataType.DATE,
    universalIdentifier: 'opportunity-signed-on',
  },
  {
    name: 'isQualified',
    type: FieldMetadataType.BOOLEAN,
    universalIdentifier: 'opportunity-is-qualified',
  },
  {
    name: 'notes',
    type: FieldMetadataType.RICH_TEXT,
    universalIdentifier: 'opportunity-notes',
  },
  {
    name: 'company',
    type: FieldMetadataType.RELATION,
    universalIdentifier: 'opportunity-company',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetFields: [
      {
        name: 'industry',
        type: FieldMetadataType.TEXT,
        universalIdentifier: 'company-industry',
      },
      {
        name: 'address',
        type: FieldMetadataType.ADDRESS,
        universalIdentifier: 'company-address',
      },
      {
        name: 'isPartner',
        type: FieldMetadataType.BOOLEAN,
        universalIdentifier: 'company-is-partner',
      },
    ],
  },
];

const evaluate = (expression: string, record: Record<string, unknown>) =>
  evaluateValidationRuleExpression({
    expression,
    record,
    fields: FIELDS,
    now: NOW,
  });

const WON_NEEDS_AMOUNT = 'stage != "WON" or not isEmpty(amount)';

describe('evaluateValidationRuleExpression', () => {
  it('should fail a won opportunity with an empty amount', () => {
    expect(
      evaluate(WON_NEEDS_AMOUNT, {
        stage: 'WON',
        amount: { amountMicros: null, currencyCode: 'USD' },
      }),
    ).toEqual({ status: 'failed' });
  });

  it('should pass a won opportunity with an amount', () => {
    expect(
      evaluate(WON_NEEDS_AMOUNT, {
        stage: 'WON',
        amount: { amountMicros: 1000000, currencyCode: 'USD' },
      }),
    ).toEqual({ status: 'passed' });
  });

  it('should pass an open opportunity with an empty amount', () => {
    expect(
      evaluate(WON_NEEDS_AMOUNT, {
        stage: 'OPEN',
        amount: { amountMicros: null, currencyCode: 'USD' },
      }),
    ).toEqual({ status: 'passed' });
  });

  it('should report an expression that does not parse as errored', () => {
    expect(evaluate('stage ==', { stage: 'WON' }).status).toBe('errored');
  });

  it('should treat a field missing from the record as null', () => {
    expect(evaluate('not isDefined(stage)', {})).toEqual({ status: 'passed' });
  });

  it('should evaluate a path through a null relation to null', () => {
    const record = { company: null };

    expect(evaluate('isDefined(company)', record)).toEqual({
      status: 'failed',
    });
    expect(evaluate('isDefined(company.industry)', record)).toEqual({
      status: 'failed',
    });
    expect(evaluate('company.industry == "SaaS"', record)).toEqual({
      status: 'failed',
    });
    expect(evaluate('isEmpty(company.address)', record)).toEqual({
      status: 'passed',
    });
  });

  it('should never order a missing value against a defined one', () => {
    expect(evaluate('company.employees < 10', { company: null })).toEqual({
      status: 'failed',
    });
    expect(evaluate('closeDate < now', { closeDate: null })).toEqual({
      status: 'failed',
    });
  });

  it('should read a related record', () => {
    expect(
      evaluate('company.industry == "SaaS"', {
        company: { industry: 'SaaS' },
      }),
    ).toEqual({ status: 'passed' });
  });

  it('should not mutate the record', () => {
    const record = { company: null, amount: { amountMicros: null } };

    evaluate('isDefined(company.industry) or isEmpty(amount)', record);

    expect(record).toEqual({ company: null, amount: { amountMicros: null } });
  });

  it('should compare dates as ISO instants against now', () => {
    expect(
      evaluate('closeDate < now', {
        closeDate: new Date('2026-01-01T00:00:00.000Z'),
      }),
    ).toEqual({ status: 'passed' });
    expect(
      evaluate('closeDate < now', { closeDate: '2027-01-01T00:00:00.000Z' }),
    ).toEqual({ status: 'failed' });
  });

  it('should compare a date against now by UTC calendar day', () => {
    const today = { signedOn: '2026-09-23' };
    const yesterday = { signedOn: '2026-09-22' };

    expect(evaluate('signedOn >= now', today)).toEqual({ status: 'passed' });
    expect(evaluate('signedOn <= now', today)).toEqual({ status: 'passed' });
    expect(evaluate('signedOn < now', today)).toEqual({ status: 'failed' });
    expect(evaluate('signedOn > now', today)).toEqual({ status: 'failed' });
    expect(evaluate('now <= signedOn', today)).toEqual({ status: 'passed' });
    expect(evaluate('signedOn >= now', yesterday)).toEqual({
      status: 'failed',
    });
    expect(evaluate('signedOn < now', yesterday)).toEqual({ status: 'passed' });
  });

  it('should compare a date against a date-time by its UTC calendar day', () => {
    expect(
      evaluate('signedOn >= closeDate', {
        signedOn: '2026-09-23',
        closeDate: '2026-09-24T01:00:00+02:00',
      }),
    ).toEqual({ status: 'passed' });
    expect(
      evaluate('closeDate > "2026-09-23"', {
        closeDate: '2026-09-23T10:00:00.000Z',
      }),
    ).toEqual({ status: 'failed' });
  });

  it('should check that a date equals a date-time by its UTC calendar day', () => {
    const record = {
      signedOn: '2026-09-01',
      createdAt: '2026-09-23T10:00:00.000Z',
    };

    expect(
      evaluate('signedOn == dateTrunc(createdAt, "MONTH")', record),
    ).toEqual({ status: 'passed' });
    expect(
      evaluate('signedOn != dateTrunc(createdAt, "MONTH")', record),
    ).toEqual({ status: 'failed' });
    expect(evaluate('signedOn == createdAt', record)).toEqual({
      status: 'failed',
    });
  });

  it('should keep comparing dates and plain texts as strings', () => {
    expect(
      evaluate('signedOn < "2026-09-24"', { signedOn: '2026-09-23' }),
    ).toEqual({ status: 'passed' });
    expect(
      evaluate('signedOn < "not a date"', { signedOn: '2026-09-23' }),
    ).toEqual({ status: 'passed' });
  });

  it('should check that a text contains another text', () => {
    const expression = 'includes(company.industry, "Soft")';

    expect(evaluate(expression, { company: { industry: 'Software' } })).toEqual(
      { status: 'passed' },
    );
    expect(evaluate(expression, { company: { industry: 'Hardware' } })).toEqual(
      { status: 'failed' },
    );
    expect(evaluate(expression, { company: { industry: null } })).toEqual({
      status: 'failed',
    });
  });

  it('should check that a list contains a value', () => {
    expect(
      evaluate('includes(tags, "PRIORITY")', { tags: ['NEW', 'PRIORITY'] }),
    ).toEqual({ status: 'passed' });
  });

  it('should check that a value is in a list field', () => {
    const expression = '"PRIORITY" in tags';

    expect(evaluate(expression, { tags: ['NEW', 'PRIORITY'] })).toEqual({
      status: 'passed',
    });
    expect(evaluate(expression, { tags: ['NEW'] })).toEqual({
      status: 'failed',
    });
    expect(evaluate(expression, { tags: [] })).toEqual({ status: 'failed' });
    expect(evaluate(expression, { tags: null })).toEqual({ status: 'failed' });
    expect(evaluate(expression, {})).toEqual({ status: 'failed' });
  });

  it('should not look for a value inside a text', () => {
    expect(evaluate('"W" in stage', { stage: 'WON' })).toEqual({
      status: 'failed',
    });
  });

  it('should check that a value is in a list of values', () => {
    const expression = 'stage in ["WON", "LOST"]';

    expect(evaluate(expression, { stage: 'LOST' })).toEqual({
      status: 'passed',
    });
    expect(evaluate(expression, { stage: 'OPEN' })).toEqual({
      status: 'failed',
    });
    expect(evaluate(expression, { stage: null })).toEqual({
      status: 'failed',
    });
  });

  it('should not treat whitespace as empty', () => {
    expect(evaluate('isEmpty(stage)', { stage: ' ' })).toEqual({
      status: 'failed',
    });
  });

  it('should read a Boolean field without a value as false', () => {
    expect(evaluate('isQualified', { isQualified: null })).toEqual({
      status: 'failed',
    });
    expect(evaluate('isQualified', {})).toEqual({ status: 'failed' });
    expect(evaluate('isQualified', { isQualified: true })).toEqual({
      status: 'passed',
    });
    expect(
      evaluate('company.isPartner', { company: { isPartner: null } }),
    ).toEqual({ status: 'failed' });
  });

  it('should treat a rich text as empty when its markdown is blank, whatever its blocknote holds', () => {
    expect(
      evaluate('isEmpty(notes)', { notes: { markdown: '', blocknote: '[]' } }),
    ).toEqual({ status: 'passed' });
    expect(
      evaluate('isEmpty(notes)', {
        notes: {
          markdown: '\n',
          blocknote: '[{"type":"paragraph","content":[]}]',
        },
      }),
    ).toEqual({ status: 'passed' });
    expect(
      evaluate('isEmpty(notes)', {
        notes: { markdown: 'Signed', blocknote: '[{"type":"paragraph"}]' },
      }),
    ).toEqual({ status: 'failed' });
  });

  it('should report an expression that does not return a boolean', () => {
    expect(evaluate('stage', { stage: 'WON' })).toEqual({
      status: 'errored',
      errorMessage: 'Expression did not return true or false',
      errorCode: 'NON_BOOLEAN_RESULT',
    });
  });

  it('should report an expression that cannot be parsed', () => {
    expect(evaluate('stage ==', { stage: 'WON' }).status).toBe('errored');
  });
});

const A_TO_B_TO_C =
  'stage == previous.stage or (isEmpty(previous.stage) and stage == "A") or (previous.stage == "A" and stage == "B") or (previous.stage == "B" and stage == "C")';

describe('evaluateValidationRuleExpression with previous values', () => {
  const evaluateTransition = ({
    previousRecord,
    record,
  }: {
    previousRecord?: Record<string, unknown>;
    record: Record<string, unknown>;
  }) =>
    evaluateValidationRuleExpression({
      expression: A_TO_B_TO_C,
      record,
      previousRecord,
      fields: FIELDS,
      now: NOW,
    });

  it('should pass a step to the next stage', () => {
    expect(
      evaluateTransition({
        previousRecord: { stage: 'A' },
        record: { stage: 'B' },
      }),
    ).toEqual({
      status: 'passed',
    });
  });

  it('should fail a skipped stage', () => {
    expect(
      evaluateTransition({
        previousRecord: { stage: 'A' },
        record: { stage: 'C' },
      }),
    ).toEqual({
      status: 'failed',
    });
  });

  it('should pass an update that leaves the stage as it was', () => {
    expect(
      evaluateTransition({
        previousRecord: { stage: 'C' },
        record: { stage: 'C' },
      }),
    ).toEqual({
      status: 'passed',
    });
  });

  it('should read every previous value as empty without a stored record', () => {
    expect(evaluateTransition({ record: { stage: 'A' } })).toEqual({
      status: 'passed',
    });
    expect(evaluateTransition({ record: { stage: 'B' } })).toEqual({
      status: 'failed',
    });
  });

  it('should read a previous Boolean as empty without a stored record', () => {
    const evaluateFrozenQualification = (
      previousRecord: Record<string, unknown> | undefined,
    ) =>
      evaluateValidationRuleExpression({
        expression:
          'isEmpty(previous.isQualified) or previous.isQualified == isQualified',
        record: { isQualified: true },
        previousRecord,
        fields: FIELDS,
        now: NOW,
      });

    expect(evaluateFrozenQualification(undefined)).toEqual({
      status: 'passed',
    });
    expect(evaluateFrozenQualification({ isQualified: false })).toEqual({
      status: 'failed',
    });
  });

  it('should read a previous composite subfield as empty without a stored record', () => {
    expect(
      evaluateValidationRuleExpression({
        expression: 'previous.amount.amountMicros != amount.amountMicros',
        record: { amount: { amountMicros: 500, currencyCode: 'USD' } },
        fields: FIELDS,
        now: NOW,
      }),
    ).toEqual({ status: 'passed' });
  });

  it('should compare a composite subfield with its previous value', () => {
    expect(
      evaluateValidationRuleExpression({
        expression: 'amount.amountMicros >= previous.amount.amountMicros',
        record: { amount: { amountMicros: 500, currencyCode: 'USD' } },
        previousRecord: { amount: { amountMicros: 1000, currencyCode: 'USD' } },
        fields: FIELDS,
        now: NOW,
      }),
    ).toEqual({ status: 'failed' });
  });

  it('should read the previous value of a field named now', () => {
    expect(
      evaluateValidationRuleExpression({
        expression: 'previous.now == "draft"',
        record: { now: 'sent' },
        previousRecord: { now: 'draft' },
        fields: [
          {
            name: 'now',
            type: FieldMetadataType.TEXT,
            universalIdentifier: 'opportunity-now',
          },
        ],
        now: NOW,
      }),
    ).toEqual({ status: 'passed' });
  });
});
